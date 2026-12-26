"use client";

import { createContext, useContext, useState, type FormEvent, type ReactNode } from "react";
import { courseName } from "@/lib/courses";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Announcement, Assessment, CourseSettings, Resource, ResourceKind, Result } from "@/lib/types";
import { FEATURES } from "@/content/site";
import { useMe } from "./context";
import { loadSlots, ScheduleEditor, WeekView } from "./Timetable";
import { BUCKET, ResourceItem } from "./Resources";
import { PortalShell } from "./Shell";
import { DataTable, EmailChoices, emailAnnouncements, Empty, fmtDate, Phone, friendly, KINDS, Linkify, Loaded, Msg, must, today, useAsync, useBusy, type Note } from "./ui";

const NAV = [
  { href: "/portal/teacher", label: "My Classes & Students" },
  { href: "/portal/teacher/timetable", label: "Timetable" },
  { href: "/portal/teacher/announcements", label: "Announcements" },
  ...(FEATURES.resources ? [{ href: "/portal/teacher/resources", label: "Lectures & Notes" }] : []),
  ...(FEATURES.attendance ? [{ href: "/portal/teacher/attendance", label: "Attendance" }] : []),
  ...(FEATURES.marks ? [{ href: "/portal/teacher/marks", label: "Tests & Marks" }] : []),
  { href: "/portal/teacher/settings", label: "Class Link" },
  { href: "/portal/teacher/profile", label: "My Profile" },
];

const STORE = "aeh-course";
type Ctx = { courses: string[]; course: string | null; loading: boolean; error?: string };
const CourseCtx = createContext<Ctx | null>(null);

/** Loads the teacher's assigned courses and shows the course picker above every teacher page. */
export function TeacherShell({ children }: { children: ReactNode }) {
  const { me } = useMe();
  const q = useAsync(async () =>
    (must(await supabaseBrowser().from("course_teachers").select("course_id").eq("teacher_id", me.id)) as { course_id: string }[]).map((r) => r.course_id), [me.id]);
  const [picked, setPicked] = useState<string | null>(() => (typeof window === "undefined" ? null : sessionStorage.getItem(STORE)));

  const courses = q.data ?? [];
  const course = courses.includes(picked ?? "") ? picked : courses[0] ?? null;
  const pick = (id: string) => { setPicked(id); sessionStorage.setItem(STORE, id); };

  const toolbar = (
    <div className="portal-toolbar card">
      <label htmlFor="course-pick">Course</label>
      <select id="course-pick" value={course ?? ""} disabled={!courses.length} onChange={(e) => pick(e.target.value)}>
        {q.loading ? <option>Loading…</option> : !courses.length ? <option>No courses assigned</option>
          : courses.map((id) => <option key={id} value={id}>{courseName(id)}</option>)}
      </select>
    </div>
  );
  return (
    <CourseCtx.Provider value={{ courses, course, loading: q.loading, error: q.error }}>
      <PortalShell kind="teacher" nav={NAV} toolbar={toolbar}>{children}</PortalShell>
    </CourseCtx.Provider>
  );
}

/** Wraps a teacher page: waits for the course list and handles "no courses assigned". */
function WithCourse({ children }: { children: (course: string) => ReactNode }) {
  const v = useContext(CourseCtx);
  if (!v) throw new Error("WithCourse must be used inside TeacherShell");
  if (v.error) return <div className="form-msg show error">{v.error}</div>;
  if (v.loading) return <p className="muted">Loading…</p>;
  if (!v.course) return <Empty title="No courses assigned yet">AEH Education Hub will assign your courses. They will appear here once assigned.</Empty>;
  return <div key={v.course}>{children(v.course)}</div>;
}

type Student = { id: string; full_name: string | null; email: string; phone: string | null; status: string };

async function loadStudents(course: string): Promise<Student[]> {
  const enr = must(await supabaseBrowser().from("enrollments").select("student_id, status").eq("course_id", course)) as { student_id: string; status: string }[];
  if (!enr.length) return [];
  const names = must(await supabaseBrowser().from("profiles").select("id, full_name, email, phone").in("id", enr.map((e) => e.student_id))) as Omit<Student, "status">[];
  return enr
    .map((e) => ({ ...(names.find((n) => n.id === e.student_id) ?? { id: e.student_id, full_name: "Student", email: "", phone: null }), status: e.status }))
    .sort((a, b) => (a.full_name ?? "").localeCompare(b.full_name ?? ""));
}

function Students({ course }: { course: string }) {
  const q = useAsync(() => loadStudents(course), [course]);
  return (
    <Loaded q={q}>
      {(list) => (
        <>
          <h2>Students <small className="muted">{list.length}</small></h2>
          {list.length ? (
            <DataTable heads={["Name", "Email", "Phone", "Status"]}>
              {list.map((s) => (
                <tr key={s.id}><td>{s.full_name}</td><td><a href={`mailto:${s.email}`}>{s.email}</a></td><td><Phone phone={s.phone} name={s.full_name} /></td><td><span className="pill">{s.status}</span></td></tr>
              ))}
            </DataTable>
          ) : <Empty title="No students enrolled yet">Students appear here once AEH Education Hub enrolls them in this course.</Empty>}
        </>
      )}
    </Loaded>
  );
}
export const TeacherStudents = () => <WithCourse>{(c) => <Students course={c} />}</WithCourse>;

function Announcements({ course }: { course: string }) {
  const q = useAsync(async () => must(await supabaseBrowser().from("announcements").select("*").eq("course_id", course).order("created_at", { ascending: false })) as Announcement[], [course]);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();

  const post = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    run(async () => {
      const { data, error } = await supabaseBrowser().from("announcements").insert({ course_id: course, title: String(f.get("title")).trim(), body: String(f.get("body")).trim() }).select("id");
      if (error) return setNote({ text: friendly(error), error: true });
      const mail = f.get("email") ? await emailAnnouncements((data ?? []).map((r) => r.id as number), { parents: !!f.get("parents") }) : null;
      form.reset(); setNote({ text: mail ? `Posted to students. ${mail.text}` : "Posted to students.", error: mail?.error }); q.reload();
    });
  };
  const remove = async (id: number) => {
    if (!confirm("Delete this announcement?")) return;
    const { error } = await supabaseBrowser().from("announcements").delete().eq("id", id);
    if (error) return alert(friendly(error));
    q.reload();
  };

  return (
    <>
      <h2>Post an Announcement</h2>
      <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={post}>
        <label htmlFor="a-title">Title</label><input id="a-title" name="title" required maxLength={200} />
        <label htmlFor="a-body" style={{ marginTop: 12 }}>Message</label><textarea id="a-body" name="body" rows={4} maxLength={5000} />
        <EmailChoices />
        <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Please wait…" : "Post to students"}</button>
        <Msg note={note} />
      </form>
      <h2 style={{ marginTop: 34 }}>Previous Announcements</h2>
      <Loaded q={q}>
        {(rows) => rows.length ? rows.map((a) => (
          <article className="card announcement" key={a.id}>
            <h3>{a.title}</h3><p style={{ whiteSpace: "pre-wrap" }}><Linkify text={a.body} /></p>
            <div className="btn-row"><small className="muted">{fmtDate(a.created_at)}</small><button className="btn btn-outline btn-sm" onClick={() => remove(a.id)}>Delete</button></div>
          </article>
        )) : <Empty title="No announcements yet">Posts you make here are shown to all students in this course.</Empty>}
      </Loaded>
    </>
  );
}
export const TeacherAnnouncements = () => <WithCourse>{(c) => <Announcements course={c} />}</WithCourse>;

const MAX_FILE = 50 * 1024 * 1024;

function Resources({ course }: { course: string }) {
  const q = useAsync(async () => must(await supabaseBrowser().from("resources").select("*").eq("course_id", course).order("created_at", { ascending: false })) as Resource[], [course]);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();

  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const file = f.get("file") as File | null, url = String(f.get("url") ?? "").trim();
    const hasFile = !!file && file.size > 0;
    if (!hasFile && !url) return setNote({ text: "Please upload a file or paste a link.", error: true });
    if (!hasFile && !/^https:\/\//i.test(url)) return setNote({ text: "Links must start with https://", error: true });
    if (hasFile && file.size > MAX_FILE) return setNote({ text: "That file is larger than 50 MB. Upload it to YouTube or Google Drive and paste the link instead.", error: true });
    run(async () => {
      let path: string | null = null;
      if (hasFile) {
        path = `${course}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, "_").slice(-100)}`;
        const up = await supabaseBrowser().storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined });
        if (up.error) return setNote({ text: friendly(up.error), error: true });
      }
      const { error } = await supabaseBrowser().from("resources").insert({
        course_id: course, title: String(f.get("title")).trim(), kind: f.get("kind") as ResourceKind,
        description: String(f.get("description") ?? "").trim() || null, url: hasFile ? null : url, file_path: path,
      });
      if (error) { if (path) await supabaseBrowser().storage.from(BUCKET).remove([path]); return setNote({ text: friendly(error), error: true }); }
      form.reset(); setNote({ text: "Added for students." }); q.reload();
    });
  };
  const remove = async (r: Resource) => {
    if (!confirm("Delete this resource for all students?")) return;
    const { error } = await supabaseBrowser().from("resources").delete().eq("id", r.id);
    if (error) return alert(friendly(error));
    if (r.file_path) await supabaseBrowser().storage.from(BUCKET).remove([r.file_path]);
    q.reload();
  };

  return (
    <>
      <h2>Add a Lecture or Resource</h2>
      <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={add}>
        <div className="form-grid">
          <div><label htmlFor="r-title">Title</label><input id="r-title" name="title" required maxLength={200} placeholder="e.g. Lecture 5: Kinematics" /></div>
          <div><label htmlFor="r-kind">Type</label><select id="r-kind" name="kind">{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="full"><label htmlFor="r-desc">Description (optional)</label><input id="r-desc" name="description" maxLength={2000} /></div>
          <div><label htmlFor="r-file">Upload a file (PDF, video, slides; up to 50 MB)</label><input id="r-file" name="file" type="file" /></div>
          <div><label htmlFor="r-url">…or paste a link (YouTube, Google Drive)</label><input id="r-url" name="url" type="url" placeholder="https://" /></div>
        </div>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Please wait…" : "Add for students"}</button>
        <Msg note={note} />
      </form>
      <h2 style={{ marginTop: 34 }}>Uploaded Resources</h2>
      <Loaded q={q}>
        {(rows) => rows.length
          ? <ul className="resource-list">{rows.map((r) => <ResourceItem key={r.id} r={r} onDelete={remove} />)}</ul>
          : <Empty title="Nothing added yet">Lectures and notes you add here are available to every student in this course.</Empty>}
      </Loaded>
    </>
  );
}
export const TeacherResources = () => <WithCourse>{(c) => <Resources course={c} />}</WithCourse>;

type Mark = { student_id: string; present: boolean; joined_at: string | null };
const pkToday = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
const joinedTime = (t: string) => new Date(t).toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit", hour12: true });

/** Attendance for one course: a sheet for any date (students who pressed Join are already marked) and each student's total. */
export function Attendance({ course }: { course: string }) {
  const students = useAsync(() => loadStudents(course), [course]);
  const [day, setDay] = useState(pkToday());
  const [tick, setTick] = useState(0);
  const saved = useAsync(async () =>
    must(await supabaseBrowser().from("attendance").select("student_id, present, joined_at").eq("course_id", course).eq("held_on", day)) as Mark[], [course, day, tick]);

  return (
    <>
      <h2>Attendance</h2>
      <p className="muted">Students who press <b>Join</b> during class time are marked present automatically, with the time they joined. Check the list and save to mark everyone else.</p>
      <Loaded q={students}>
        {(list) => !list.length ? <Empty title="No students enrolled yet">You can take attendance once students are enrolled.</Empty> : (
          <>
            <div className="card portal-toolbar">
              <label htmlFor="att-date">Class date</label>
              <input type="date" id="att-date" value={day} max={pkToday()} style={{ width: "auto" }} onChange={(e) => setDay(e.target.value)} />
            </div>
            {saved.error ? <div className="form-msg show error">{saved.error}</div>
              : saved.loading || !saved.data ? <p className="muted">Loading…</p>
              : <AttendanceSheet key={`${day}-${tick}`} course={course} day={day} students={list} saved={saved.data} onSaved={() => setTick((t) => t + 1)} />}
            <AttendanceSummary course={course} students={list} refresh={tick} />
          </>
        )}
      </Loaded>
    </>
  );
}

function AttendanceSheet({ course, day, students, saved, onSaved }: { course: string; day: string; students: Student[]; saved: Mark[]; onSaved: () => void }) {
  const joined = Object.fromEntries(saved.filter((r) => r.joined_at).map((r) => [r.student_id, r.joined_at!]));
  // Once anyone is recorded for the day (for example by pressing Join), students with no record start as absent.
  const [present, setPresent] = useState<Record<string, boolean>>(() => {
    const by = Object.fromEntries(saved.map((r) => [r.student_id, r.present]));
    return Object.fromEntries(students.map((s) => [s.id, by[s.id] ?? !saved.length]));
  });
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!day) return setNote({ text: "Choose a date.", error: true });
    run(async () => {
      const rows = Object.entries(present).map(([student_id, p]) => ({ course_id: course, student_id, held_on: day, present: p }));
      const { error } = await supabaseBrowser().from("attendance").upsert(rows, { onConflict: "course_id,student_id,held_on" });
      if (error) return setNote({ text: friendly(error), error: true });
      setNote({ text: `Attendance saved for ${fmtDate(day)}.` });
      onSaved();
    });
  };

  return (
    <form onSubmit={save}>
      <DataTable heads={["Student", "Joined", "Present"]}>
        {students.map((s) => (
          <tr key={s.id}>
            <td>{s.full_name}</td>
            <td>{joined[s.id] ? <span className="pill good">Joined {joinedTime(joined[s.id])}</span> : <span className="muted">—</span>}</td>
            <td>
              <label className="switch">
                <input type="checkbox" checked={present[s.id]} onChange={(e) => setPresent({ ...present, [s.id]: e.target.checked })} />{" "}
                <span>{present[s.id] ? "Present" : "Absent"}</span>
              </label>
            </td>
          </tr>
        ))}
      </DataTable>
      <div className="btn-row" style={{ marginTop: 16 }}>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Please wait…" : "Save attendance"}</button>
        <button className="btn btn-outline" type="button" onClick={() => setPresent(Object.fromEntries(students.map((s) => [s.id, true])))}>Mark all present</button>
      </div>
      <Msg note={note} />
    </form>
  );
}
function AttendanceSummary({ course, students, refresh }: { course: string; students: Student[]; refresh: number }) {
  const q = useAsync(async () =>
    must(await supabaseBrowser().from("attendance").select("student_id, present").eq("course_id", course)) as Mark[], [course, refresh]);
  return (
    <>
      <h2 style={{ marginTop: 34 }}>Attendance so far</h2>
      <Loaded q={q}>
        {(rows) => {
          return (
            <DataTable heads={["Student", "Attended", "Rate"]}>
              {students.map((s) => {
                const mine = rows.filter((r) => r.student_id === s.id), p = mine.filter((r) => r.present).length;
                const pct = mine.length ? Math.round((p / mine.length) * 100) : null;
                return (
                  <tr key={s.id}>
                    <td>{s.full_name}</td>
                    <td>{mine.length ? `${p} of ${mine.length} class${mine.length === 1 ? "" : "es"}` : "No classes recorded"}</td>
                    <td>{pct === null ? "—" : <span className={`pill ${pct >= 75 ? "good" : pct >= 50 ? "ok" : "low"}`}>{pct}%</span>}</td>
                  </tr>
                );
              })}
            </DataTable>
          );
        }}
      </Loaded>
    </>
  );
}

export const TeacherAttendance = () => <WithCourse>{(c) => <Attendance course={c} />}</WithCourse>;

function Marks({ course }: { course: string }) {
  const tests = useAsync(async () => must(await supabaseBrowser().from("assessments").select("*").eq("course_id", course).order("held_on", { ascending: false })) as Assessment[], [course]);
  const students = useAsync(() => loadStudents(course), [course]);
  const [testId, setTestId] = useState<number | null>(null);
  const test = tests.data?.find((t) => t.id === testId) ?? tests.data?.[0];
  const [n1, setN1] = useState<Note>(null);
  const [b1, run1] = useBusy();

  const create = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    run1(async () => {
      const { data, error } = await supabaseBrowser().from("assessments")
        .insert({ course_id: course, title: String(f.get("title")).trim(), held_on: String(f.get("held_on")), max_marks: Number(f.get("max_marks")) })
        .select("id").single();
      if (error) return setN1({ text: friendly(error), error: true });
      form.reset(); setN1({ text: "Test created. Enter marks below." }); setTestId(data.id); tests.reload();
    });
  };
  const removeTest = async () => {
    if (!test || !confirm("Delete this test and all its marks?")) return;
    const { error } = await supabaseBrowser().from("assessments").delete().eq("id", test.id);
    if (error) return alert(friendly(error));
    setTestId(null); tests.reload();
  };

  return (
    <>
      <h2>Create a Test</h2>
      <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={create}>
        <div className="form-grid">
          <div><label htmlFor="t-title">Test name</label><input id="t-title" name="title" required maxLength={200} placeholder="e.g. Chapter 3 quiz" /></div>
          <div><label htmlFor="t-date">Date</label><input id="t-date" name="held_on" type="date" defaultValue={today()} required /></div>
          <div><label htmlFor="t-max">Total marks</label><input id="t-max" name="max_marks" type="number" min={1} step={0.5} required defaultValue={50} /></div>
        </div>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={b1}>{b1 ? "Please wait…" : "Create test"}</button>
        <Msg note={n1} />
      </form>
      <h2 style={{ marginTop: 34 }}>Enter Marks</h2>
      <Loaded q={tests}>
        {(list) => !list.length || !test ? <Empty title="No tests yet">Create a test above, then enter each student&apos;s marks.</Empty> : (
          <>
            <div className="card portal-toolbar">
              <label htmlFor="test-pick">Test</label>
              <select id="test-pick" value={test.id} onChange={(e) => setTestId(Number(e.target.value))}>
                {list.map((t) => <option key={t.id} value={t.id}>{t.title} ({fmtDate(t.held_on)}, out of {Number(t.max_marks)})</option>)}
              </select>
              <button className="btn btn-outline btn-sm" type="button" onClick={removeTest}>Delete test</button>
            </div>
            <Loaded q={students}>{(s) => <MarksSheet key={test.id} test={test} students={s} />}</Loaded>
          </>
        )}
      </Loaded>
    </>
  );
}

function MarksSheet({ test, students }: { test: Assessment; students: Student[] }) {
  const q = useAsync(async () => must(await supabaseBrowser().from("results").select("*").eq("assessment_id", test.id)) as Result[], [test.id]);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();
  const max = Number(test.max_marks);

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const rows = students
      .map((s) => ({ s, v: String(f.get(`m-${s.id}`) ?? "").trim() }))
      .filter((x) => x.v !== "")
      .map(({ s, v }) => ({ assessment_id: test.id, student_id: s.id, marks: Number(v), remarks: String(f.get(`r-${s.id}`) ?? "").trim() || null }));
    if (rows.some((r) => !Number.isFinite(r.marks) || r.marks < 0 || r.marks > max)) return setNote({ text: `Marks must be between 0 and ${max}.`, error: true });
    if (!rows.length) return setNote({ text: "Enter at least one student's marks.", error: true });
    run(async () => {
      const { error } = await supabaseBrowser().from("results").upsert(rows, { onConflict: "assessment_id,student_id" });
      if (error) return setNote({ text: friendly(error), error: true });
      setNote({ text: `Marks saved for ${rows.length} student${rows.length > 1 ? "s" : ""}.` });
    });
  };

  if (!students.length) return <Empty title="No students enrolled yet" />;
  return (
    <Loaded q={q}>
      {(res) => (
        <form onSubmit={save} noValidate>
          <DataTable heads={["Student", `Marks (out of ${max})`, "Remarks"]}>
            {students.map((s) => {
              const r = res.find((x) => x.student_id === s.id);
              return (
                <tr key={s.id}>
                  <td>{s.full_name}</td>
                  <td><input type="number" name={`m-${s.id}`} min={0} max={max} step={0.5} defaultValue={r ? Number(r.marks) : ""} style={{ maxWidth: 120 }} aria-label={`Marks for ${s.full_name}`} /></td>
                  <td><input name={`r-${s.id}`} maxLength={500} defaultValue={r?.remarks ?? ""} aria-label={`Remarks for ${s.full_name}`} /></td>
                </tr>
              );
            })}
          </DataTable>
          <button className="btn btn-primary" type="submit" style={{ marginTop: 16 }} disabled={busy}>{busy ? "Please wait…" : "Save marks"}</button>
          <Msg note={note} />
        </form>
      )}
    </Loaded>
  );
}
export const TeacherMarks = () => <WithCourse>{(c) => <Marks course={c} />}</WithCourse>;

function Settings({ course }: { course: string }) {
  const q = useAsync(async () => must(await supabaseBrowser().from("course_settings").select("*").eq("course_id", course).maybeSingle()) as CourseSettings | null, [course]);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget), url = String(f.get("meeting_url")).trim();
    if (url && !/^https:\/\//i.test(url)) return setNote({ text: "The link must start with https://", error: true });
    run(async () => {
      const { error } = await supabaseBrowser().from("course_settings").upsert({
        course_id: course, meeting_url: url || null, schedule_note: String(f.get("schedule_note")).trim() || null, updated_at: new Date().toISOString(),
      });
      if (error) return setNote({ text: friendly(error), error: true });
      setNote({ text: "Saved. Students can now see this." });
    });
  };

  return (
    <>
      <h2>Class Link</h2>
      <p className="muted">Students see these on their portal for {courseName(course)}.</p>
      <Loaded q={{ ...q, data: q.loading ? undefined : q.data ?? ({} as Partial<CourseSettings>) }}>
        {(s) => (
          <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={save}>
            <label htmlFor="s-url">Google Meet or Zoom class link (used for every class unless a class has its own link)</label>
            <input id="s-url" name="meeting_url" type="url" placeholder="https://" defaultValue={s.meeting_url ?? ""} />
            <label htmlFor="s-sched" style={{ marginTop: 12 }}>Schedule summary (shown on the course card)</label>
            <input id="s-sched" name="schedule_note" maxLength={500} placeholder="e.g. Mon, Wed & Fri, 4:00 – 5:00 PM" defaultValue={s.schedule_note ?? ""} />
            <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Please wait…" : "Save"}</button>
            <Msg note={note} />
          </form>
        )}
      </Loaded>
    </>
  );
}
export const TeacherSettings = () => <WithCourse>{(c) => <Settings course={c} />}</WithCourse>;

function Timetable({ course }: { course: string }) {
  const v = useContext(CourseCtx)!;
  const q = useAsync(async () => {
    const [slots, settings] = await Promise.all([
      loadSlots(v.courses),
      supabaseBrowser().from("course_settings").select("course_id, meeting_url").in("course_id", v.courses).then(must) as Promise<{ course_id: string; meeting_url: string | null }[]>,
    ]);
    return { slots, links: Object.fromEntries(settings.map((s) => [s.course_id, s.meeting_url])) };
  }, [v.courses.join()]);
  return (
    <>
      <h2>My Timetable</h2>
      <p className="muted">Your weekly classes across all your courses. Students see the same times and links.</p>
      <Loaded q={q}>{(d) => <WeekView slots={d.slots} links={d.links} />}</Loaded>
      <ScheduleEditor course={course} onChange={q.reload} />
    </>
  );
}
export const TeacherTimetable = () => <WithCourse>{(c) => <Timetable course={c} />}</WithCourse>;
