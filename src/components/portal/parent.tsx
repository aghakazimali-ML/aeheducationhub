"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { courseName, getCourse } from "@/lib/courses";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Announcement, CourseSettings, Fee, Profile, ScheduleSlot } from "@/lib/types";
import { useMe } from "./context";
import { FeeList, rupees } from "./fees";
import { PortalShell } from "./Shell";
import { CalendarExport, loadSlots, NextClass, WeekView } from "./Timetable";
import { DataTable, Empty, fmtDate, Linkify, Loaded, must, Phone, useAsync } from "./ui";
import { FEATURES, SITE } from "@/content/site";

const NAV = [
  { href: "/portal/parent", label: "Overview" },
  { href: "/portal/parent/timetable", label: "Timetable" },
  { href: "/portal/parent/attendance", label: "Attendance" },
  ...(FEATURES.fees ? [{ href: "/portal/parent/fees", label: "Fees" }] : []),
  { href: "/portal/parent/announcements", label: "Announcements" },
  { href: "/portal/parent/profile", label: "My Profile" },
];

type Child = Pick<Profile, "id" | "full_name" | "email">;
type Family = {
  children: Child[];
  courses: Record<string, string[]>; // child id → active course ids
  settings: Record<string, CourseSettings>;
  teachers: Record<string, { name: string; phone: string | null }[]>;
  slots: ScheduleSlot[];
};
type Ctx = { q: ReturnType<typeof useAsync<Family>>; child: string | null; setChild: (id: string) => void };
const FamilyCtx = createContext<Ctx | null>(null);
const STORE = "aeh-child";

export function ParentShell({ children }: { children: ReactNode }) {
  const { me } = useMe();
  const sb = supabaseBrowser();
  const q = useAsync<Family>(async () => {
    const links = must(await sb.from("parent_links").select("student_id").eq("parent_id", me.id)) as { student_id: string }[];
    const ids = links.map((l) => l.student_id);
    if (!ids.length) return { children: [], courses: {}, settings: {}, teachers: {}, slots: [] };
    const [kids, enr] = await Promise.all([
      sb.from("profiles").select("id, full_name, email").in("id", ids).order("full_name").then(must) as Promise<Child[]>,
      sb.from("enrollments").select("student_id, course_id").in("student_id", ids).eq("status", "active").then(must) as Promise<{ student_id: string; course_id: string }[]>,
    ]);
    const courseIds = [...new Set(enr.map((e) => e.course_id))];
    const [settings, ct, slots] = courseIds.length ? await Promise.all([
      sb.from("course_settings").select("*").in("course_id", courseIds).then(must) as Promise<CourseSettings[]>,
      sb.from("course_teachers").select("course_id, teacher_id").in("course_id", courseIds).then(must) as Promise<{ course_id: string; teacher_id: string }[]>,
      loadSlots(courseIds),
    ]) : [[], [], []];
    const tp = ct.length ? must(await sb.from("profiles").select("id, full_name, phone").in("id", [...new Set(ct.map((t) => t.teacher_id))])) as { id: string; full_name: string | null; phone: string | null }[] : [];
    const teachers: Family["teachers"] = {};
    ct.forEach((t) => { const p = tp.find((x) => x.id === t.teacher_id); (teachers[t.course_id] ??= []).push({ name: p?.full_name || "Teacher", phone: p?.phone ?? null }); });
    const courses: Family["courses"] = {};
    enr.forEach((e) => (courses[e.student_id] ??= []).push(e.course_id));
    return { children: kids, courses, settings: Object.fromEntries(settings.map((s) => [s.course_id, s])), teachers, slots };
  }, [me.id]);

  const [picked, setPicked] = useState<string | null>(() => { try { return localStorage.getItem(STORE); } catch { return null; } });
  const kids = q.data?.children ?? [];
  const child = kids.find((k) => k.id === picked)?.id ?? kids[0]?.id ?? null;
  const setChild = (id: string) => { setPicked(id); try { localStorage.setItem(STORE, id); } catch { /* private mode */ } };

  const toolbar = kids.length > 1 ? (
    <div className="portal-toolbar card">
      <label htmlFor="pick-child">Child</label>
      <select id="pick-child" value={child ?? ""} onChange={(e) => setChild(e.target.value)}>
        {kids.map((k) => <option key={k.id} value={k.id}>{k.full_name || k.email}</option>)}
      </select>
    </div>
  ) : undefined;

  return (
    <FamilyCtx.Provider value={{ q, child, setChild }}>
      <PortalShell kind="parent" nav={NAV} toolbar={toolbar}>{children}</PortalShell>
    </FamilyCtx.Provider>
  );
}

function useFamily() {
  const v = useContext(FamilyCtx);
  if (!v) throw new Error("useFamily must be used inside ParentShell");
  return v;
}

type View = { family: Family; child: Child; courses: string[]; slots: ScheduleSlot[]; links: Record<string, string | null | undefined> };

/** Wraps a parent page: loading, no linked child, and the chosen child's courses. */
function Page({ title, children }: { title: (c: Child) => string; children: (v: View) => ReactNode }) {
  const { q, child } = useFamily();
  return (
    <Loaded q={q}>
      {(family) => {
        const kid = family.children.find((k) => k.id === child);
        if (!kid) return (
          <Empty title="No child linked to your account yet">
            Please ask AEH Education Hub to link your child&apos;s student account: call or WhatsApp {SITE.phone}.
          </Empty>
        );
        const courses = family.courses[kid.id] ?? [];
        const view: View = {
          family, child: kid, courses,
          slots: family.slots.filter((s) => courses.includes(s.course_id)),
          links: Object.fromEntries(courses.map((id) => [id, family.settings[id]?.meeting_url])),
        };
        return (
          <>
            <h2>{title(kid)}</h2>
            {courses.length ? children(view) : <Empty title={`${first(kid)} isn't enrolled in a course yet`}>Courses appear here once AEH Education Hub confirms the enrollment.</Empty>}
          </>
        );
      }}
    </Loaded>
  );
}
const first = (c: Child) => (c.full_name || "Your child").split(" ")[0];

type Att = { course_id: string; held_on: string; present: boolean; joined_at: string | null };
const useAttendance = (id: string) =>
  useAsync(async () => must(await supabaseBrowser().from("attendance").select("course_id, held_on, present, joined_at").eq("student_id", id).order("held_on", { ascending: false })) as Att[], [id]);
const rate = (rows: Att[]) => (rows.length ? Math.round((rows.filter((r) => r.present).length / rows.length) * 100) : null);
const tone = (p: number) => (p >= 75 ? "good" : p >= 50 ? "ok" : "low");

export function ParentOverview() {
  return <Page title={(c) => `${first(c)}'s overview`}>{(v) => <Overview v={v} />}</Page>;
}

function Overview({ v }: { v: View }) {
  const att = useAttendance(v.child.id);
  const fees = useAsync(async () => !FEATURES.fees ? [] : must(await supabaseBrowser().from("fees").select("*").eq("student_id", v.child.id).eq("status", "due")) as Fee[], [v.child.id]);
  const owed = (fees.data ?? []).reduce((n, f) => n + f.amount, 0);
  const all = rate(att.data ?? []);
  return (
    <>
      <NextClass slots={v.slots} links={v.links} />
      <div className={`grid ${FEATURES.fees ? "grid-3" : "grid-2"} dash-stats`}>
        <div className="card stat-card"><small>Courses</small><strong>{v.courses.length}</strong><span className="muted">Active enrollments</span></div>
        <div className="card stat-card"><small>Attendance</small><strong>{all === null ? "—" : `${all}%`}</strong><span className="muted">{att.data?.length ? `${att.data.filter((r) => r.present).length} of ${att.data.length} classes` : "No classes recorded yet"}</span></div>
        {FEATURES.fees && <div className={`card stat-card${owed ? " alert" : ""}`}><small>Fees due</small><strong>{fees.loading ? "…" : owed ? rupees(owed) : "Rs 0"}</strong><span className="muted">{owed ? "See Fees to pay" : "All paid"}</span></div>}
      </div>
      <div className="grid grid-2">
        {v.courses.map((id) => {
          const c = getCourse(id), mine = (att.data ?? []).filter((r) => r.course_id === id), p = rate(mine);
          return (
            <article className="card" key={id}>
              <span className="badge">{c?.level}</span>
              <h3>{courseName(id)}</h3>
              <ul className="info-list">
                <li><span>Teacher</span><span>{(v.family.teachers[id] ?? []).map((t) => t.name).join(", ") || "To be announced"}</span></li>
                <li><span>Attendance</span><span>{p === null ? "No classes yet" : <span className={`pill ${tone(p)}`}>{p}% · {mine.filter((r) => r.present).length}/{mine.length}</span>}</span></li>
                <li><span>Classes</span><span>{v.slots.filter((s) => s.course_id === id).length || "Timetable coming soon"}{v.slots.some((s) => s.course_id === id) && " a week"}</span></li>
              </ul>
              {(v.family.teachers[id] ?? []).filter((t) => t.phone).slice(0, 1).map((t) => (
                <p key={t.name} className="muted" style={{ marginTop: 12, fontSize: ".85rem" }}>Contact {t.name}: <Phone phone={t.phone} name={t.name} text={`Assalam o Alaikum ${t.name.split(" ")[0]}, I am ${first(v.child)}'s parent (${courseName(id)}).`} /></p>
              ))}
            </article>
          );
        })}
      </div>
    </>
  );
}

export function ParentTimetable() {
  return (
    <Page title={(c) => `${first(c)}'s timetable`}>
      {(v) => (
        <>
          <p className="muted">Weekly live classes in Pakistan time. Add them to your calendar to get a reminder too.</p>
          <div className="btn-row" style={{ marginBottom: 16 }}><CalendarExport slots={v.slots} links={v.links} /></div>
          <NextClass slots={v.slots} links={v.links} />
          <WeekView slots={v.slots} links={v.links} />
        </>
      )}
    </Page>
  );
}

export function ParentAttendance() {
  return <Page title={(c) => `${first(c)}'s attendance`}>{(v) => <AttendanceView v={v} />}</Page>;
}

function AttendanceView({ v }: { v: View }) {
  const att = useAttendance(v.child.id);
  return (
    <Loaded q={att}>
      {(rows) => (
        <>
          <div className="grid grid-3 dash-stats">
            {v.courses.map((id) => {
              const mine = rows.filter((r) => r.course_id === id), p = rate(mine);
              return (
                <div className="card stat-card" key={id}>
                  <small>{courseName(id)}</small>
                  <strong>{p === null ? "—" : `${p}%`}</strong>
                  <span className="muted">{mine.length ? `${mine.filter((r) => r.present).length} of ${mine.length} classes attended` : "No classes recorded yet"}</span>
                </div>
              );
            })}
          </div>
          {rows.length ? (
            <DataTable heads={["Date", "Course", "Status", "Joined"]}>
              {rows.slice(0, 60).map((r) => (
                <tr key={r.course_id + r.held_on}>
                  <td>{fmtDate(r.held_on)}</td>
                  <td>{courseName(r.course_id)}</td>
                  <td><span className={`pill ${r.present ? "good" : "low"}`}>{r.present ? "Present" : "Absent"}</span></td>
                  <td>{r.joined_at ? new Date(r.joined_at).toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit", hour12: true }) : "—"}</td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty title="No attendance yet">Attendance appears after each class: your child is marked present when they join the class from their portal.</Empty>}
        </>
      )}
    </Loaded>
  );
}

export function ParentFees() {
  const { q } = useFamily();
  return (
    <>
      <h2>Fees</h2>
      <Loaded q={q}>
        {(f) => f.children.length
          ? <FeeList studentIds={f.children.map((c) => c.id)} names={f.children.length > 1 ? Object.fromEntries(f.children.map((c) => [c.id, c.full_name || c.email])) : undefined} />
          : <Empty title="No child linked to your account yet">Please ask AEH Education Hub to link your child&apos;s student account.</Empty>}
      </Loaded>
    </>
  );
}

export function ParentAnnouncements() {
  return <Page title={() => "Announcements"}>{(v) => <AnnouncementList ids={v.courses} />}</Page>;
}

function AnnouncementList({ ids }: { ids: string[] }) {
  const q = useAsync(async () =>
    must(await supabaseBrowser().from("announcements").select("*").in("course_id", ids).order("created_at", { ascending: false }).limit(60)) as Announcement[], [ids.join()]);
  return (
    <Loaded q={q}>
      {(rows) => rows.length ? rows.map((a) => (
        <article className="card announcement" key={a.id}>
          <span className="badge">{courseName(a.course_id)}</span>
          <h3>{a.title}</h3>
          <p style={{ whiteSpace: "pre-wrap" }}><Linkify text={a.body} /></p>
          <small className="muted">{fmtDate(a.created_at)}</small>
        </article>
      )) : <Empty title="No announcements yet">Teachers&apos; updates for your child&apos;s classes appear here.</Empty>}
    </Loaded>
  );
}
