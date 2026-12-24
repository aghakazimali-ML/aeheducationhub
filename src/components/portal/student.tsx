"use client";

import Link from "next/link";
import { createContext, useContext, type ReactNode } from "react";
import { getCourse, courseName } from "@/lib/courses";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Announcement, CourseSettings, Resource, ScheduleSlot } from "@/lib/types";
import { FEATURES } from "@/content/site";
import { CalendarExport, DAYS, loadSlots, NextClass, WeekView } from "./Timetable";
import { joinLabel } from "@/lib/live";
import { Linkify } from "./ui";
import { useMe } from "./context";
import { ResourceItem } from "./Resources";
import { FeeList } from "./fees";
import { PortalShell } from "./Shell";
import { DataTable, Empty, fmtDate, Loaded, must, useAsync } from "./ui";

const NAV = [
  { href: "/portal/student", label: "My Courses" },
  { href: "/portal/student/timetable", label: "Timetable" },
  { href: "/portal/student/announcements", label: "Announcements" },
  ...(FEATURES.resources ? [{ href: "/portal/student/resources", label: "Lectures & Notes" }] : []),
  ...(FEATURES.marks || FEATURES.attendance ? [{ href: "/portal/student/progress", label: FEATURES.marks ? "My Progress" : "My Attendance" }] : []),
  ...(FEATURES.fees ? [{ href: "/portal/student/fees", label: "My Fees" }] : []),
  { href: "/portal/student/profile", label: "My Profile" },
];

type Enrolled = { ids: string[]; settings: Record<string, CourseSettings>; teachers: Record<string, string[]>; slots: ScheduleSlot[] };
const Ctx = createContext<ReturnType<typeof useAsync<Enrolled>> | null>(null);

/** Loads the student's active courses once and shares them with every student page. */
export function StudentShell({ children }: { children: ReactNode }) {
  const { me } = useMe();
  const q = useAsync<Enrolled>(async () => {
    const sb = supabaseBrowser();
    const enr = must(await sb.from("enrollments").select("course_id, status").eq("student_id", me.id)) as { course_id: string; status: string }[];
    const ids = enr.filter((e) => e.status === "active").map((e) => e.course_id);
    if (!ids.length) return { ids, settings: {}, teachers: {}, slots: [] };
    const [settings, ct, slots] = await Promise.all([
      sb.from("course_settings").select("*").in("course_id", ids).then(must) as Promise<CourseSettings[]>,
      sb.from("course_teachers").select("course_id, teacher_id").in("course_id", ids).then(must) as Promise<{ course_id: string; teacher_id: string }[]>,
      loadSlots(ids),
    ]);
    const names = ct.length
      ? (must(await sb.from("profiles").select("id, full_name").in("id", [...new Set(ct.map((t) => t.teacher_id))])) as { id: string; full_name: string | null }[])
      : [];
    const teachers: Record<string, string[]> = {};
    ct.forEach((t) => (teachers[t.course_id] ??= []).push(names.find((n) => n.id === t.teacher_id)?.full_name || "Teacher"));
    return { ids, settings: Object.fromEntries(settings.map((s) => [s.course_id, s])), teachers, slots };
  }, [me.id]);
  return <Ctx.Provider value={q}><PortalShell kind="student" nav={NAV}>{children}</PortalShell></Ctx.Provider>;
}

function useEnrolled() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useEnrolled must be used inside StudentShell");
  return v;
}

function NotEnrolled() {
  return (
    <Empty title="You're not enrolled in any course yet">
      Once AEH Education Hub confirms your registration, your courses will appear here.{" "}
      <Link href="/register">Register for a course</Link> or <Link href="/contact">contact us</Link>.
    </Empty>
  );
}

/** Wraps a student page: loading, errors and the not-enrolled state. */
function Page({ title, children }: { title: string; children: (d: Enrolled) => ReactNode }) {
  const q = useEnrolled();
  return (
    <>
      <h2>{title}</h2>
      <Loaded q={q}>{(d) => (d.ids.length ? children(d) : <NotEnrolled />)}</Loaded>
    </>
  );
}

const links = (d: Enrolled) => Object.fromEntries(d.ids.map((id) => [id, d.settings[id]?.meeting_url]));
const classTimes = (slots: ScheduleSlot[]) => slots.map((x) => `${DAYS[x.weekday].slice(0, 3)} ${x.start_time.slice(0, 5)}`).join(", ");

export function StudentTimetable() {
  return (
    <Page title="My Timetable">
      {(d) => (
        <>
          <p className="muted">Your weekly live classes, in Pakistan time. Press Join when the class starts: it opens Google Meet or Zoom and marks you present. You also get an email reminder before each class.</p>
          <div className="btn-row" style={{ marginBottom: 16 }}><CalendarExport slots={d.slots} links={links(d)} /></div>
          <NextClass slots={d.slots} links={links(d)} track />
          <WeekView slots={d.slots} links={links(d)} track />
        </>
      )}
    </Page>
  );
}

export function StudentCourses() {
  return (
    <Page title="My Courses">
      {(d) => (
        <>
        <NextClass slots={d.slots} links={links(d)} track />
        <div className="grid grid-2">
          {d.ids.map((id) => {
            const c = getCourse(id), s = d.settings[id];
            return (
              <article className="card" key={id}>
                <span className="badge">{c?.level}</span>
                <h3>{courseName(id)}</h3>
                <ul className="info-list">
                  <li><span>Teacher</span><span>{(d.teachers[id] ?? ["To be announced"]).join(", ")}</span></li>
                  <li><span>Classes</span><span>{classTimes(d.slots.filter((x) => x.course_id === id)) || s?.schedule_note || "Timetable coming soon"}</span></li>
                </ul>
                <div className="btn-row" style={{ marginTop: 18 }}>
                  {s?.meeting_url
                    ? <a className="btn btn-primary btn-sm" href={s.meeting_url} target="_blank" rel="noopener noreferrer">{joinLabel(s.meeting_url)}</a>
                    : <span className="muted">Class link will be shared by your teacher.</span>}
                  <Link className="btn btn-outline btn-sm" href={`/courses/${id}`}>Course details</Link>
                </div>
              </article>
            );
          })}
        </div>
        </>
      )}
    </Page>
  );
}

function Announcements({ ids }: { ids: string[] }) {
  const q = useAsync(async () =>
    must(await supabaseBrowser().from("announcements").select("*").in("course_id", ids).order("created_at", { ascending: false }).limit(100)) as Announcement[], [ids.join()]);
  return (
    <Loaded q={q}>
      {(rows) => rows.length ? rows.map((a) => (
        <article className="card announcement" key={a.id}>
          <span className="badge">{courseName(a.course_id)}</span>
          <h3>{a.title}</h3>
          <p style={{ whiteSpace: "pre-wrap" }}><Linkify text={a.body} /></p>
          <small className="muted">{fmtDate(a.created_at)}</small>
        </article>
      )) : <Empty title="No announcements yet">Your teachers&apos; updates will appear here.</Empty>}
    </Loaded>
  );
}
export const StudentAnnouncements = () => <Page title="Announcements">{(d) => <Announcements ids={d.ids} />}</Page>;

function Resources({ ids }: { ids: string[] }) {
  const q = useAsync(async () =>
    must(await supabaseBrowser().from("resources").select("*").in("course_id", ids).order("created_at", { ascending: false })) as Resource[], [ids.join()]);
  return (
    <Loaded q={q}>
      {(rows) => rows.length ? ids.map((id) => {
        const items = rows.filter((r) => r.course_id === id);
        return items.length ? (
          <div key={id}>
            <h3 className="group-title">{courseName(id)}</h3>
            <ul className="resource-list">{items.map((r) => <ResourceItem key={r.id} r={r} />)}</ul>
          </div>
        ) : null;
      }) : <Empty title="Nothing uploaded yet">Recorded lectures, notes and past papers from your teachers will appear here.</Empty>}
    </Loaded>
  );
}
export const StudentResources = () => <Page title="Lectures & Notes">{(d) => <Resources ids={d.ids} />}</Page>;

type ResultRow = { marks: number; remarks: string | null; assessments: { title: string; held_on: string; max_marks: number; course_id: string } | null };

function Progress({ ids }: { ids: string[] }) {
  const { me } = useMe();
  const q = useAsync(async () => {
    const sb = supabaseBrowser();
    const [results, att] = await Promise.all([
      sb.from("results").select("marks, remarks, assessments(title, held_on, max_marks, course_id)").eq("student_id", me.id).then(must) as Promise<ResultRow[]>,
      sb.from("attendance").select("course_id, present").eq("student_id", me.id).then(must) as Promise<{ course_id: string; present: boolean }[]>,
    ]);
    return { results, att };
  }, [me.id]);
  return (
    <Loaded q={q}>
      {({ results, att }) => {
        const res = results.filter((r) => r.assessments).sort((a, b) => b.assessments!.held_on.localeCompare(a.assessments!.held_on));
        return (
          <>
            <div className="grid grid-3">
              {ids.map((id) => {
                const a = att.filter((x) => x.course_id === id), p = a.filter((x) => x.present).length;
                return (
                  <div className="card stat-card" key={id}>
                    <small>{courseName(id)}</small>
                    <strong>{a.length ? `${Math.round((p / a.length) * 100)}%` : "—"}</strong>
                    <span className="muted">{a.length ? `${p} of ${a.length} classes attended` : "No attendance yet"}</span>
                  </div>
                );
              })}
            </div>
            <p className="muted" style={{ marginTop: 14 }}>You are marked present when you press Join during class time. Your teacher can correct any class.</p>
            {FEATURES.marks && <h2 style={{ marginTop: 34 }}>Test Results</h2>}
            {!FEATURES.marks ? null : res.length ? (
              <DataTable heads={["Date", "Course", "Test", "Marks", "%", "Remarks"]}>
                {res.map((r, i) => {
                  const t = r.assessments!, pct = Math.round((r.marks / t.max_marks) * 100);
                  return (
                    <tr key={i}>
                      <td>{fmtDate(t.held_on)}</td><td>{courseName(t.course_id)}</td><td>{t.title}</td>
                      <td>{Number(r.marks)} / {Number(t.max_marks)}</td>
                      <td><span className={`pill ${pct >= 70 ? "good" : pct >= 50 ? "ok" : "low"}`}>{pct}%</span></td>
                      <td>{r.remarks}</td>
                    </tr>
                  );
                })}
              </DataTable>
            ) : <Empty title="No results yet">Marks from your tests will appear here once your teacher enters them.</Empty>}
          </>
        );
      }}
    </Loaded>
  );
}
export const StudentProgress = () => <Page title="Attendance">{(d) => <Progress ids={d.ids} />}</Page>;

export function StudentFees() {
  const { me } = useMe();
  return (
    <>
      <h2>My Fees</h2>
      <FeeList studentIds={[me.id]} />
    </>
  );
}
