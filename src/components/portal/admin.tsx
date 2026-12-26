"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { CATEGORIES, courseName, getCourse, getCourses } from "@/lib/courses";
import { supabaseBrowser } from "@/lib/supabase/client";
import { LOGIN_PATH } from "@/lib/paths";
import type { Announcement, ContactMessage, CourseTeacher, Enrollment, Profile, Registration, Role } from "@/lib/types";
import { FEATURES, SITE } from "@/content/site";
import { ScheduleEditor } from "./Timetable";
import { Attendance } from "./teacher";
import { useMe } from "./context";
import { PortalShell } from "./Shell";
import { DataTable, EmailChoices, emailAnnouncements, Empty, fmtDate, friendly, Linkify, Loaded, Phone, Msg, must, useAsync, useBusy, type Note } from "./ui";

const NAV = [
  { href: "/portal/admin", label: "Dashboard" },
  { href: "/portal/admin/registrations", label: "Registrations" },
  { href: "/portal/admin/accounts", label: "Create Account" },
  { href: "/portal/admin/users", label: "Users & Roles" },
  { href: "/portal/admin/parents", label: "Parents" },
  { href: "/portal/admin/enrollments", label: "Enrollments" },
  { href: "/portal/admin/teachers", label: "Teacher Assignments" },
  { href: "/portal/admin/timetable", label: "Timetable" },
  { href: "/portal/admin/live", label: "Live Classes" },
  { href: "/portal/admin/attendance", label: "Attendance" },
  ...(FEATURES.fees ? [{ href: "/portal/admin/fees", label: "Fees" }] : []),
  { href: "/portal/admin/announcements", label: "Announcements" },
  { href: "/portal/admin/messages", label: "Messages" },
  { href: "/portal/admin/profile", label: "My Profile" },
];

export const AdminShell = ({ children }: { children: ReactNode }) => <PortalShell kind="admin" nav={NAV}>{children}</PortalShell>;

const sb = () => supabaseBrowser();
const allProfiles = async () => must(await sb().from("profiles").select("*").order("created_at", { ascending: false })) as Profile[];
const isPendingTeacher = (p: Profile) => p.role === "student" && p.requested_role === "teacher";

function Person({ p }: { p?: Profile }) {
  return p ? <>{p.full_name || "(no name)"}<br /><small className="muted">{p.email}</small></> : <>Unknown</>;
}

function CourseOptions() {
  return CATEGORIES.map((cat) => (
    <optgroup key={cat.id} label={cat.name}>
      {getCourses().filter((c) => c.category === cat.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </optgroup>
  ));
}

/** A status dropdown that saves as soon as it changes. */
function StatusSelect({ value, options, save }: { value: string; options: string[]; save: (v: string) => PromiseLike<{ error: unknown }> }) {
  const [v, setV] = useState(value);
  return (
    <select className="select-sm" value={v} aria-label="Status" onChange={async (e) => {
      const next = e.target.value, prev = v;
      setV(next);
      const { error } = await save(next);
      if (error) { alert(friendly(error)); setV(prev); }
    }}>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}

export function AdminUsers() {
  const { me } = useMe();
  const q = useAsync(allProfiles, []);
  const [search, setSearch] = useState("");

  const setRole = async (id: string, role: Role) => {
    if (role === "admin" && !confirm("Give this person full admin access?")) return q.reload();
    const { error } = await sb().rpc("set_user_role", { target: id, new_role: role });
    if (error) alert(friendly(error));
    q.reload();
  };

  return (
    <Loaded q={q}>
      {(users) => {
        const pending = users.filter(isPendingTeacher);
        const needle = search.toLowerCase();
        return (
          <>
            <h2>Teacher Requests</h2>
            {pending.length ? (
              <DataTable heads={["Name", "Phone", "Signed up", ""]}>
                {pending.map((p) => (
                  <tr key={p.id}>
                    <td><Person p={p} /></td><td><Phone phone={p.phone} name={p.full_name} /></td><td>{fmtDate(p.created_at)}</td>
                    <td><button className="btn btn-primary btn-sm" onClick={() => setRole(p.id, "teacher")}>Approve as teacher</button></td>
                  </tr>
                ))}
              </DataTable>
            ) : <p className="muted">No pending teacher requests.</p>}
            <h2 style={{ marginTop: 34 }}>All Users <small className="muted">{users.length}</small></h2>
            <input type="search" placeholder="Search by name or email" style={{ marginBottom: 14 }} value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
            <DataTable heads={["Name", "Phone", "Signed up", "Role"]}>
              {users.filter((u) => !needle || `${u.full_name} ${u.email}`.toLowerCase().includes(needle)).map((u) => (
                <tr key={u.id}>
                  <td><Person p={u} /></td><td><Phone phone={u.phone} name={u.full_name} /></td><td>{fmtDate(u.created_at)}</td>
                  <td>
                    <select className="select-sm" value={u.role} disabled={u.id === me.id} aria-label={`Role for ${u.email}`}
                      onChange={(e) => setRole(u.id, e.target.value as Role)}>
                      {["student", "parent", "teacher", "admin"].map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </DataTable>
          </>
        );
      }}
    </Loaded>
  );
}

export function AdminEnrollments() {
  const q = useAsync(async () => {
    const [users, enr] = await Promise.all([allProfiles(), sb().from("enrollments").select("*").order("created_at", { ascending: false }).then(must) as Promise<Enrollment[]>]);
    return { users, enr };
  }, []);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();

  const enroll = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () => {
      const { error } = await sb().from("enrollments").insert({ student_id: String(f.get("student")), course_id: String(f.get("course")) });
      if (error) return setNote({ text: /duplicate/.test(error.message) ? "This student is already enrolled in that course." : friendly(error), error: true });
      setNote({ text: "Student enrolled." }); q.reload();
    });
  };
  const remove = async (en: Enrollment) => {
    if (!confirm("Remove this student from the course? Their marks and attendance are kept.")) return;
    const { error } = await sb().from("enrollments").delete().eq("course_id", en.course_id).eq("student_id", en.student_id);
    if (error) return alert(friendly(error));
    q.reload();
  };

  return (
    <Loaded q={q}>
      {({ users, enr }) => {
        const by = Object.fromEntries(users.map((u) => [u.id, u]));
        const students = users.filter((u) => u.role === "student").sort((a, b) => (a.full_name ?? "").localeCompare(b.full_name ?? ""));
        return (
          <>
            <h2>Enroll a Student</h2>
            <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={enroll}>
              <div className="form-grid">
                <div>
                  <label htmlFor="e-student">Student</label>
                  <select id="e-student" name="student" required defaultValue="">
                    <option value="">Select a student</option>
                    {students.map((s) => <option key={s.id} value={s.id}>{s.full_name || s.email} ({s.email})</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="e-course">Course</label>
                  <select id="e-course" name="course" required defaultValue=""><option value="">Select a course</option><CourseOptions /></select>
                </div>
              </div>
              <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Please wait…" : "Enroll"}</button>
              <Msg note={note} />
              {!students.length && <p className="muted" style={{ margin: "10px 0 0", fontSize: ".85rem" }}>No students yet. Create one under <b>Create Account</b>, or approve a registration.</p>}
            </form>
            <h2 style={{ marginTop: 34 }}>All Enrollments <small className="muted">{enr.length}</small></h2>
            {enr.length ? (
              <DataTable heads={["Student", "Course", "Since", "Status", ""]}>
                {enr.map((en) => (
                  <tr key={en.course_id + en.student_id}>
                    <td><Person p={by[en.student_id]} /></td><td>{courseName(en.course_id)}</td><td>{fmtDate(en.created_at)}</td>
                    <td><StatusSelect value={en.status} options={["active", "paused", "completed"]}
                      save={(status) => sb().from("enrollments").update({ status }).eq("course_id", en.course_id).eq("student_id", en.student_id)} /></td>
                    <td><button className="btn btn-outline btn-sm" onClick={() => remove(en)}>Remove</button></td>
                  </tr>
                ))}
              </DataTable>
            ) : <Empty title="No enrollments yet">Enroll students above.</Empty>}
          </>
        );
      }}
    </Loaded>
  );
}

export function AdminTeachers() {
  const q = useAsync(async () => {
    const [users, ct, enr] = await Promise.all([
      allProfiles(),
      sb().from("course_teachers").select("*").then(must) as Promise<CourseTeacher[]>,
      sb().from("enrollments").select("course_id, status").then(must) as Promise<Pick<Enrollment, "course_id" | "status">[]>,
    ]);
    return { users, ct, enr };
  }, []);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();

  const assign = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () => {
      const { error } = await sb().from("course_teachers").insert({ teacher_id: String(f.get("teacher")), course_id: String(f.get("course")) });
      if (error) return setNote({ text: /duplicate/.test(error.message) ? "This teacher is already assigned to that course." : friendly(error), error: true });
      setNote({ text: "Teacher assigned." }); q.reload();
    });
  };
  const remove = async (t: CourseTeacher) => {
    if (!confirm("Remove this teacher from the course?")) return;
    const { error } = await sb().from("course_teachers").delete().eq("course_id", t.course_id).eq("teacher_id", t.teacher_id);
    if (error) return alert(friendly(error));
    q.reload();
  };

  return (
    <Loaded q={q}>
      {({ users, ct, enr }) => {
        const by = Object.fromEntries(users.map((u) => [u.id, u]));
        const teachers = users.filter((u) => u.role === "teacher").sort((a, b) => (a.full_name ?? "").localeCompare(b.full_name ?? ""));
        const students = (course: string) => enr.filter((e) => e.course_id === course && e.status === "active").length;
        const courses = (teacher: string) => ct.filter((t) => t.teacher_id === teacher).length;
        return (
          <>
            <h2>Assign a Teacher to a Course</h2>
            <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={assign}>
              <div className="form-grid">
                <div>
                  <label htmlFor="t-teacher">Teacher</label>
                  <select id="t-teacher" name="teacher" required defaultValue="">
                    <option value="">Select a teacher</option>
                    {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name || t.email} · {courses(t.id)} course{courses(t.id) === 1 ? "" : "s"}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="t-course">Course</label>
                  <select id="t-course" name="course" required defaultValue=""><option value="">Select a course</option><CourseOptions /></select>
                </div>
              </div>
              <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Please wait…" : "Assign"}</button>
              <Msg note={note} />
              {!teachers.length && <p className="muted" style={{ margin: "10px 0 0", fontSize: ".85rem" }}>No teachers yet. Create a teacher under <b>Create Account</b> (choose the Teacher role).</p>}
            </form>
            <h2 style={{ marginTop: 34 }}>Current Assignments</h2>
            {ct.length ? (
              <DataTable heads={["Course", "Teacher", "Students enrolled", ""]}>
                {[...ct].sort((a, b) => courseName(a.course_id).localeCompare(courseName(b.course_id))).map((t) => (
                  <tr key={t.course_id + t.teacher_id}>
                    <td>{courseName(t.course_id)}</td><td><Person p={by[t.teacher_id]} /></td><td>{students(t.course_id)}</td>
                    <td><button className="btn btn-outline btn-sm" onClick={() => remove(t)}>Remove</button></td>
                  </tr>
                ))}
              </DataTable>
            ) : <Empty title="No assignments yet">Assign teachers above.</Empty>}
          </>
        );
      }}
    </Loaded>
  );
}

export function AdminRegistrations() {
  const q = useAsync(async () => {
    const [rows, users] = await Promise.all([
      sb().from("registrations").select("*").order("created_at", { ascending: false }).limit(500).then(must) as Promise<Registration[]>,
      allProfiles(),
    ]);
    return { rows, users };
  }, []);

  const [creating, setCreating] = useState<Registration | null>(null);
  const enroll = async (student: string, r: Registration) => {
    const { error } = await sb().from("enrollments").insert({ student_id: student, course_id: r.course_id });
    if (error && !/duplicate/.test(error.message)) return alert(friendly(error));
    await sb().from("registrations").update({ status: "enrolled" }).eq("id", r.id);
    q.reload();
  };

  return (
    <Loaded q={q}>
      {({ rows, users }) => {
        const byEmail = Object.fromEntries(users.map((u) => [u.email.toLowerCase(), u]));
        return (
          <>
            <h2>Website Registrations <small className="muted">{rows.length}</small></h2>
            <p className="muted">Approve a registration to create the student&apos;s account and enrol them in the course in one step.</p>
            {creating && (
              <div style={{ marginBottom: 22 }}>
                <CreateAccount key={creating.id} from={creating} onDone={() => q.reload()} onClose={() => setCreating(null)} />
              </div>
            )}
            {rows.length ? (
              <DataTable heads={["Date", "Student", "Contact", "Course", "Status", ""]}>
                {rows.map((r) => {
                  const acct = byEmail[r.email.toLowerCase()];
                  const isCourse = !!r.course_id && !!getCourse(r.course_id);
                  return (
                    <tr key={r.id}>
                      <td>{fmtDate(r.created_at)}</td>
                      <td>{r.student_name}{r.parent_name && <><br /><small className="muted">Parent: {r.parent_name}</small></>}<br /><small className="muted">{r.class_level}</small></td>
                      <td><a href={`mailto:${r.email}`}>{r.email}</a><br /><Phone phone={r.phone} name={r.parent_name || r.student_name}
                        text={`Assalam o Alaikum, this is AEH Education Hub about ${r.student_name}'s registration for ${r.course_name || "our course"}.`} /></td>
                      <td>{r.course_name || r.course_id}{r.notes && <><br /><small className="muted">{r.notes}</small></>}</td>
                      <td><StatusSelect key={r.status} value={r.status} options={["new", "contacted", "enrolled", "declined"]}
                        save={(status) => sb().from("registrations").update({ status }).eq("id", r.id)} /></td>
                      <td>
                        {acct && isCourse && acct.role === "student"
                          ? <button className="btn btn-primary btn-sm" onClick={() => enroll(acct.id, r)}>Enroll</button>
                          : !acct && isCourse
                            ? <button className="btn btn-primary btn-sm" onClick={() => setCreating(r)}>Approve & create account</button>
                            : <small className="muted">{acct ? "Has account" : "Workshop"}</small>}
                      </td>
                    </tr>
                  );
                })}
              </DataTable>
            ) : <Empty title="No registrations yet">Registrations from the website form appear here.</Empty>}
          </>
        );
      }}
    </Loaded>
  );
}

export function AdminMessages() {
  const q = useAsync(async () => must(await sb().from("contact_messages").select("*").order("created_at", { ascending: false }).limit(500)) as ContactMessage[], []);
  return (
    <Loaded q={q}>
      {(rows) => (
        <>
          <h2>Contact Messages <small className="muted">{rows.length}</small></h2>
          {rows.length ? rows.map((m) => (
            <article className="card announcement" key={m.id}>
              <div className="btn-row" style={{ justifyContent: "space-between" }}>
                <h3>{m.subject || "Message"}</h3>
                <StatusSelect value={m.status} options={["new", "replied", "closed"]} save={(status) => sb().from("contact_messages").update({ status }).eq("id", m.id)} />
              </div>
              <p>{m.message}</p>
              <small className="muted">{m.name} · <a href={`mailto:${m.email}`}>{m.email}</a>{m.phone && <> · <Phone phone={m.phone} name={m.name} /></>} · {fmtDate(m.created_at)}</small>
            </article>
          )) : <Empty title="No messages yet">Messages from the contact form appear here.</Empty>}
        </>
      )}
    </Loaded>
  );
}

type Created = { id: string; email: string; password: string; generated: boolean; warnings: string[] };

type ParentFor = { childId: string; childName: string; name?: string; phone?: string };

/** The student accounts, for choosing a parent's child. */
function useStudents(enabled: boolean) {
  return useAsync(async () => enabled
    ? must(await sb().from("profiles").select("id, full_name, email").eq("role", "student").order("full_name")) as Pick<Profile, "id" | "full_name" | "email">[]
    : [], [enabled]);
}

/** Creates a student, teacher or parent account through the admin-create-user Edge Function. */
export function CreateAccount({ from, parentFor, onDone, onClose }: { from?: Registration; parentFor?: ParentFor; onDone?: () => void; onClose?: () => void }) {
  const [note, setNote] = useState<Note>(null);
  const [done, setDone] = useState<(Created & { name: string; role: string }) | null>(null);
  const [role, setRole] = useState<"student" | "teacher" | "parent">(parentFor ? "parent" : "student");
  const [addParent, setAddParent] = useState<ParentFor | null>(null);
  const students = useStudents(role === "parent" && !parentFor);
  const [busy, run] = useBusy();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const body = {
      full_name: String(f.get("full_name")).trim(), email: String(f.get("email")).trim(), phone: String(f.get("phone")).trim(),
      role, course_id: role === "parent" ? null : String(f.get("course") ?? "") || null, password: String(f.get("password")), registration_id: from?.id ?? null,
      student_ids: role === "parent" ? [parentFor?.childId ?? String(f.get("child") ?? "")].filter(Boolean) : [],
    };
    if (role === "parent" && !body.student_ids.length) return setNote({ text: "Choose the parent's child.", error: true });
    run(async () => {
      const { data, error } = await sb().functions.invoke<Created>("admin-create-user", { body });
      if (error) {
        let msg = error.message;
        try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* keep the generic message */ }
        return setNote({ text: friendly({ message: msg }), error: true });
      }
      setNote(null); setDone({ ...data!, name: body.full_name, role: body.role }); form.reset(); onDone?.();
    });
  };

  if (addParent) return <CreateAccount parentFor={addParent} onDone={onDone} onClose={() => { setAddParent(null); setDone(null); onClose?.(); }} />;
  if (done) {
    const portal = LOGIN_PATH[done.role as Role].slice(1);
    const msg = `Assalam o Alaikum ${done.name}! Your AEH Education Hub ${done.role} account is ready.\nLog in: ${SITE.url}/${portal}\nEmail: ${done.email}\nPassword: ${done.password}\nPlease change your password after logging in (My Profile).`;
    return (
      <div className="card">
        <h3>Account created for {done.name}</h3>
        <ul className="info-list">
          <li><span>Email</span><span>{done.email}</span></li>
          <li><span>Password</span><span><code>{done.password}</code></span></li>
          <li><span>Role</span><span>{done.role}</span></li>
        </ul>
        {done.warnings.map((w) => <div key={w} className="form-msg show error">{w}</div>)}
        <p className="muted" style={{ marginTop: 12 }}>Send these login details to the {done.role}. This password is shown only once.</p>
        <div className="btn-row">
          <button className="btn btn-primary btn-sm" type="button" onClick={() => navigator.clipboard?.writeText(msg)}>Copy login details</button>
          <a className="btn btn-outline btn-sm" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a>
          {done.role === "student" && (
            <button className="btn btn-outline btn-sm" type="button" onClick={() => setAddParent({ childId: done.id, childName: done.name, name: from?.parent_name ?? undefined, phone: from?.phone })}>
              Create a parent account{from?.parent_name ? ` for ${from.parent_name}` : ""}
            </button>
          )}
          <button className="btn btn-soft btn-sm" type="button" onClick={() => { setDone(null); onClose?.(); }}>{onClose ? "Close" : "Create another"}</button>
        </div>
      </div>
    );
  }
  return (
    <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={submit}>
      <h3>{from ? `Approve ${from.student_name}` : parentFor ? `Parent account for ${parentFor.childName}` : "Create an account"}</h3>
      <div className="form-grid">
        <div><label htmlFor="ca-name">Full name</label><input id="ca-name" name="full_name" required maxLength={120} defaultValue={from?.student_name ?? parentFor?.name} /></div>
        <div><label htmlFor="ca-email">Email</label><input id="ca-email" name="email" type="email" required maxLength={200} defaultValue={from?.email} /></div>
        <div><label htmlFor="ca-phone">Phone</label><input id="ca-phone" name="phone" type="tel" maxLength={40} defaultValue={from?.phone ?? parentFor?.phone} /></div>
        <div>
          <label htmlFor="ca-role">Account type</label>
          <select id="ca-role" value={role} disabled={!!from || !!parentFor} onChange={(e) => setRole(e.target.value as typeof role)}>
            <option value="student">Student</option><option value="parent">Parent</option><option value="teacher">Teacher</option>
          </select>
        </div>
        {role === "parent" ? (
          <div>
            <label htmlFor="ca-child">Child (student account)</label>
            {parentFor ? <input id="ca-child" value={parentFor.childName} disabled /> : (
              <select id="ca-child" name="child" required defaultValue="">
                <option value="" disabled>{students.loading ? "Loading students…" : "Choose the student"}</option>
                {(students.data ?? []).map((st) => <option key={st.id} value={st.id}>{st.full_name || st.email} · {st.email}</option>)}
              </select>
            )}
          </div>
        ) : (
          <div>
            <label htmlFor="ca-course">{from ? "Enrol in course" : "Course (students: enrol · teachers: assign)"}</label>
            <select id="ca-course" name="course" defaultValue={from?.course_id ?? ""}><option value="">No course yet</option><CourseOptions /></select>
          </div>
        )}
        <div><label htmlFor="ca-pass">Password (leave empty to generate one)</label><input id="ca-pass" name="password" type="text" minLength={8} maxLength={72} autoComplete="new-password" /></div>
      </div>
      <div className="btn-row" style={{ marginTop: 16 }}>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Please wait…" : from ? "Approve & create account" : "Create account"}</button>
        {onClose && <button className="btn btn-soft" type="button" onClick={onClose}>Cancel</button>}
      </div>
      <Msg note={note} />
    </form>
  );
}

export function AdminAccounts() {
  return (
    <>
      <h2>Create Account</h2>
      <p className="muted">Create login accounts for students, parents and teachers. The account is ready to use straight away; share the login details with the person. A parent account follows its child&apos;s classes and attendance — link more children under Parents.</p>
      <CreateAccount />
    </>
  );
}

export function AdminAttendance() {
  const [course, setCourse] = useState(getCourses()[0].id);
  return (
    <>
      <div className="portal-toolbar card">
        <label htmlFor="at-course">Course</label>
        <select id="at-course" value={course} onChange={(e) => setCourse(e.target.value)}><CourseOptions /></select>
      </div>
      <Attendance key={course} course={course} />
    </>
  );
}

export function AdminTimetable() {
  const [course, setCourse] = useState(getCourses()[0].id);
  return (
    <>
      <h2>Timetable</h2>
      <p className="muted">Set weekly class times, Google Meet or Zoom links and email reminders for any course. Teachers can also manage their own courses.</p>
      <div className="portal-toolbar card">
        <label htmlFor="tt-course">Course</label>
        <select id="tt-course" value={course} onChange={(e) => setCourse(e.target.value)}><CourseOptions /></select>
      </div>
      <ScheduleEditor key={course} course={course} />
    </>
  );
}

export function AdminAnnouncements() {
  const q = useAsync(async () => {
    const [rows, enr] = await Promise.all([
      sb().from("announcements").select("*").order("created_at", { ascending: false }).limit(200).then(must) as Promise<Announcement[]>,
      sb().from("enrollments").select("course_id").eq("status", "active").then(must) as Promise<{ course_id: string }[]>,
    ]);
    return { rows, active: [...new Set(enr.map((e) => e.course_id))] };
  }, []);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();

  const post = (e: FormEvent<HTMLFormElement>, active: string[]) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form), target = String(f.get("course"));
    const courses = target === "__all" ? active : [target];
    if (!courses.length) return setNote({ text: "No course has enrolled students yet.", error: true });
    run(async () => {
      const title = String(f.get("title")).trim(), body = String(f.get("body")).trim();
      const { data, error } = await sb().from("announcements").insert(courses.map((course_id) => ({ course_id, title, body }))).select("id");
      if (error) return setNote({ text: friendly(error), error: true });
      const posted = courses.length > 1 ? `Posted to students in ${courses.length} courses.` : "Posted to students.";
      const mail = f.get("email") ? await emailAnnouncements((data ?? []).map((r) => r.id as number), { parents: !!f.get("parents"), teachers: !!f.get("teachers") }) : null;
      form.reset(); setNote({ text: mail ? `${posted} ${mail.text}` : posted, error: mail?.error }); q.reload();
    });
  };
  const remove = async (id: number) => {
    if (!confirm("Delete this announcement?")) return;
    const { error } = await sb().from("announcements").delete().eq("id", id);
    if (error) return alert(friendly(error));
    q.reload();
  };

  return (
    <Loaded q={q}>
      {({ rows, active }) => (
        <>
          <h2>Post an Announcement</h2>
          <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={(e) => post(e, active)}>
            <label htmlFor="aa-course">Send to</label>
            <select id="aa-course" name="course" defaultValue="__all">
              <option value="__all">All enrolled students ({active.length} courses)</option>
              <CourseOptions />
            </select>
            <label htmlFor="aa-title" style={{ marginTop: 12 }}>Title</label><input id="aa-title" name="title" required maxLength={200} />
            <label htmlFor="aa-body" style={{ marginTop: 12 }}>Message</label><textarea id="aa-body" name="body" rows={4} maxLength={5000} />
            <EmailChoices teachers />
            <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Please wait…" : "Post announcement"}</button>
            <Msg note={note} />
          </form>
          <h2 style={{ marginTop: 34 }}>Recent Announcements</h2>
          {rows.length ? rows.map((a) => (
            <article className="card announcement" key={a.id}>
              <span className="badge">{courseName(a.course_id)}</span>
              <h3>{a.title}</h3><p style={{ whiteSpace: "pre-wrap" }}><Linkify text={a.body} /></p>
              <div className="btn-row"><small className="muted">{fmtDate(a.created_at)}</small><button className="btn btn-outline btn-sm" onClick={() => remove(a.id)}>Delete</button></div>
            </article>
          )) : <Empty title="No announcements yet">Announcements appear on students&apos; portals.</Empty>}
        </>
      )}
    </Loaded>
  );
}
