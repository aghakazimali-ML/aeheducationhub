"use client";

import Link from "next/link";
import { courseName } from "@/lib/courses";
import { minutesOf, pkNow, platformOf, waLink } from "@/lib/live";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Registration, ScheduleSlot } from "@/lib/types";
import { upcomingWorkshops } from "@/content/workshops";
import { hm, JoinButton } from "./Timetable";
import { Empty, fmtDate, Loaded, must, useAsync, WaIcon } from "./ui";

const sb = () => supabaseBrowser();
const count = async (q: PromiseLike<{ count: number | null; error: unknown }>) => {
  const { count: n, error } = await q;
  if (error) throw error;
  return n ?? 0;
};

function Stat({ label, value, hint, href, tone }: { label: string; value: number | string; hint?: string; href?: string; tone?: "alert" }) {
  const body = (
    <>
      <small>{label}</small>
      <strong>{value}</strong>
      {hint && <span className="muted">{hint}</span>}
    </>
  );
  return href
    ? <Link className={`card stat-card stat-link${tone === "alert" ? " alert" : ""}`} href={href}>{body}</Link>
    : <div className="card stat-card">{body}</div>;
}

export function AdminDashboard() {
  const q = useAsync(async () => {
    const { weekday, date } = pkNow();
    const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const workshops = upcomingWorkshops();
    const [newRegs, weekRegs, latest, unread, students, teachers, enrolled, slots, settings, joinedToday, seats] = await Promise.all([
      count(sb().from("registrations").select("id", { count: "exact", head: true }).eq("status", "new")),
      count(sb().from("registrations").select("id", { count: "exact", head: true }).gte("created_at", weekAgo)),
      sb().from("registrations").select("id, created_at, student_name, course_name, course_id, status").order("created_at", { ascending: false }).limit(5).then(must) as Promise<Registration[]>,
      count(sb().from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new")),
      count(sb().from("profiles").select("id", { count: "exact", head: true }).eq("role", "student")),
      count(sb().from("profiles").select("id", { count: "exact", head: true }).eq("role", "teacher")),
      sb().from("enrollments").select("student_id").eq("status", "active").then(must) as Promise<{ student_id: string }[]>,
      sb().from("class_schedule").select("*").eq("weekday", weekday).order("start_time").then(must) as Promise<ScheduleSlot[]>,
      sb().from("course_settings").select("course_id, meeting_url").then(must) as Promise<{ course_id: string; meeting_url: string | null }[]>,
      count(sb().from("attendance").select("student_id", { count: "exact", head: true }).eq("held_on", date).not("joined_at", "is", null)),
      workshops.length
        ? sb().rpc("workshop_seats_taken", { ids: workshops.map((w) => w.id) }).then(must) as Promise<{ id: string; taken: number }[]>
        : Promise.resolve([]),
    ]);
    return {
      newRegs, weekRegs, latest, unread, students, teachers,
      activeStudents: new Set(enrolled.map((e) => e.student_id)).size,
      slots, links: Object.fromEntries(settings.map((s) => [s.course_id, s.meeting_url])), joinedToday,
      workshops: workshops.map((w) => ({ ...w, taken: seats.find((s) => s.id === w.id)?.taken ?? 0 })),
    };
  }, []);

  return (
    <>
      <h2>Dashboard</h2>
      <Loaded q={q}>
        {(d) => {
          const { minutes } = pkNow();
          return (
            <>
              <div className="grid grid-4 dash-stats">
                <Stat label="New registrations" value={d.newRegs} hint={`${d.weekRegs} this week`} href="/portal/admin/registrations" tone={d.newRegs ? "alert" : undefined} />
                <Stat label="Unread messages" value={d.unread} hint="From the contact form" href="/portal/admin/messages" tone={d.unread ? "alert" : undefined} />
                <Stat label="Active students" value={d.activeStudents} hint={`${d.students} student accounts`} href="/portal/admin/enrollments" />
                <Stat label="Teachers" value={d.teachers} hint="Assign them under Teacher Assignments" href="/portal/admin/teachers" />
              </div>

              <div className="dash-cols">
                <section>
                  <h3 className="dash-h">Today&apos;s classes <small className="muted">{d.slots.length} · {d.joinedToday} joined so far</small></h3>
                  {d.slots.length ? (
                    <div className="card dash-list">
                      {d.slots.map((s) => {
                        const url = s.meet_url || d.links[s.course_id];
                        const live = minutes >= minutesOf(s.start_time) && minutes < minutesOf(s.end_time);
                        const done = minutes >= minutesOf(s.end_time);
                        const name = courseName(s.course_id);
                        return (
                          <div className={`tt-slot${live ? " live" : ""}`} key={s.id}>
                            <div>
                              <b>{name}{live && <span className="pill live-pill" style={{ marginLeft: 6 }}>Live now</span>}</b>
                              <span className="muted">{hm(s.start_time)} – {hm(s.end_time)}{url ? ` · ${platformOf(url)}` : " · no link yet"}{done ? " · finished" : ""}</span>
                            </div>
                            <div className="tt-actions">
                              {url && (
                                <a className="icon-link wa" target="_blank" rel="noopener noreferrer" title="Share this class link on WhatsApp"
                                  href={waLink(`${name} class today at ${hm(s.start_time)} (Pakistan time).\nJoin here: ${url}\n\n— AEH Education Hub`)}><WaIcon /></a>
                              )}
                              {url ? <JoinButton slot={s} url={url} /> : <Link className="btn btn-outline btn-sm" href="/portal/admin/live">Send link</Link>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : <Empty title="No classes today">Add weekly class times under Timetable.</Empty>}

                  <h3 className="dash-h">Upcoming workshops</h3>
                  {d.workshops.length ? (
                    <div className="card dash-list">
                      {d.workshops.map((w) => {
                        const left = w.seats ? Math.max(0, w.seats - w.taken) : null;
                        return (
                          <div className="tt-slot" key={w.id}>
                            <div><b>{w.title}</b><span className="muted">{fmtDate(w.date)} · {w.taken} registered</span></div>
                            {left !== null && <span className={`pill ${left === 0 ? "low" : left <= 5 ? "ok" : "good"}`}>{left === 0 ? "Full" : `${left} seats left`}</span>}
                          </div>
                        );
                      })}
                    </div>
                  ) : <p className="muted">No upcoming workshops.</p>}
                </section>

                <section>
                  <h3 className="dash-h">Latest registrations</h3>
                  {d.latest.length ? (
                    <div className="card dash-list">
                      {d.latest.map((r) => (
                        <div className="tt-slot" key={r.id}>
                          <div><b>{r.student_name}</b><span className="muted">{r.course_name || r.course_id || "—"} · {fmtDate(r.created_at)}</span></div>
                          <span className={`pill ${r.status === "new" ? "ok" : r.status === "enrolled" ? "good" : ""}`}>{r.status}</span>
                        </div>
                      ))}
                      <Link className="btn btn-outline btn-sm" style={{ marginTop: 12 }} href="/portal/admin/registrations">See all registrations</Link>
                    </div>
                  ) : <Empty title="No registrations yet">New sign-ups from the website appear here.</Empty>}

                  <h3 className="dash-h">Quick actions</h3>
                  <div className="dash-actions">
                    <Link className="btn btn-primary btn-sm" href="/portal/admin/live">Send a class link</Link>
                    <Link className="btn btn-outline btn-sm" href="/portal/admin/accounts">Create an account</Link>
                    <Link className="btn btn-outline btn-sm" href="/portal/admin/announcements">Post an announcement</Link>
                    <Link className="btn btn-outline btn-sm" href="/portal/admin/attendance">Attendance</Link>
                  </div>
                </section>
              </div>
            </>
          );
        }}
      </Loaded>
    </>
  );
}
