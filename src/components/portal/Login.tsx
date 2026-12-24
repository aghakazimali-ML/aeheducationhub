"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Profile, Role } from "@/lib/types";
import { LOGIN_PATH } from "@/lib/paths";
import { friendly, Msg, useBusy, type Note } from "./ui";

const HOME: Record<Role, string> = { student: "/portal/student", teacher: "/portal/teacher", admin: "/portal/admin", parent: "/portal/parent" };
const isPendingTeacher = (p: Profile) => p.role === "student" && p.requested_role === "teacher";

async function loadProfile(): Promise<Profile | null> {
  const sb = supabaseBrowser();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data ? { ...data, email: data.email ?? user.email ?? "" } : null;
}

type Panel = "signin" | "forgot";

const SIDE = {
  student: {
    title: "Student Portal", text: "Your courses, class timetable and announcements in one place.",
    points: ["See your enrolled courses", "Weekly timetable with Google Meet and Zoom links", "Announcements from your teachers", "Manage your profile"],
  },
  teacher: {
    title: "Teacher Portal", text: "Manage your classes, students and timetable.",
    points: ["See your classes and student lists", "Set your weekly timetable and class link", "Post announcements", "Manage your profile"],
  },
  parent: {
    title: "Parent Portal", text: "Follow your child's classes and attendance.",
    points: ["Your child's courses and live class times", "Attendance for every class", "Announcements from teachers", "Teacher contact details"],
  },
};
const LABEL = { student: "Student", parent: "Parent", teacher: "Teacher" };
const ROLE_LABEL: Record<Role, string> = { student: "Student", parent: "Parent", teacher: "Teacher", admin: "Teacher" };

export function Login({ role }: { role: "student" | "teacher" | "parent" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [panel, setPanel] = useState<Panel>("signin");
  const [note, setNote] = useState<Note>(params.get("error") ? { text: "That link is invalid or has expired. Please try again.", error: true } : null);
  const [busy, run] = useBusy();
  const side = SIDE[role];

  useEffect(() => {
    loadProfile().then((p) => { if (p && !(role === "teacher" && isPendingTeacher(p))) router.replace(HOME[p.role]); });
  }, [role, router]);

  const show = (p: Panel) => { setPanel(p); setNote(null); };
  const origin = () => window.location.origin;

  const signIn = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () => {
      const sb = supabaseBrowser();
      const { error } = await sb.auth.signInWithPassword({ email: String(f.get("email")).trim(), password: String(f.get("password")) });
      if (error) return setNote({ text: friendly(error), error: true });
      const p = await loadProfile();
      if (!p) return setNote({ text: "Your account profile could not be loaded. Please contact AEH Education Hub.", error: true });
      if (role === "teacher" && isPendingTeacher(p)) {
        await sb.auth.signOut();
        return setNote({ text: "Your teacher account is waiting for approval by AEH Education Hub. You'll be able to sign in here once it's approved.", error: true });
      }
      if (p.role !== role && !(role === "teacher" && p.role === "admin")) {
        await sb.auth.signOut();
        return setNote({ text: `This is ${p.role === "admin" ? "an" : "a"} ${p.role} account. Please sign in on the ${ROLE_LABEL[p.role]} login page.`, error: true, link: LOGIN_PATH[p.role] });
      }
      router.replace(HOME[p.role]);
      router.refresh();
    });
  };

  const forgot = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () => {
      const { error } = await supabaseBrowser().auth.resetPasswordForEmail(String(f.get("email")).trim(), { redirectTo: `${origin()}/auth/callback?next=/reset-password` });
      if (error) return setNote({ text: friendly(error), error: true });
      setNote({ text: "If an account exists for this email, we've sent a link to reset your password." });
    });
  };

  const submit = (label: string) => (
    <button className="btn btn-primary" type="submit" style={{ marginTop: 20 }} disabled={busy}>{busy ? "Please wait…" : label}</button>
  );

  return (
    <section className="login-wrap">
      <div className="login-side">
        <Image src="/logo.jpg" alt="AEH logo" width={110} height={110} />
        <h2>{side.title}</h2>
        <p>{side.text}</p>
        <ul className="check-list">{side.points.map((p) => <li key={p}>{p}</li>)}</ul>
      </div>
      <div className="login-form">
        <div style={{ width: "min(420px, 100%)" }}>
          <h2>Welcome back</h2>
          <p className="muted" style={{ marginTop: -6 }}>Log in to your {role} portal.</p>
          <nav className="auth-tabs" aria-label="Portal">
            {(["student", "parent", "teacher"] as const).map((r) => (
              <Link key={r} className={`auth-tab${role === r ? " active" : ""}`} href={LOGIN_PATH[r]} aria-current={role === r ? "page" : undefined}>{LABEL[r]}</Link>
            ))}
          </nav>
          {panel === "signin" && (
            <form onSubmit={signIn} key="signin">
              <label htmlFor="si-email">Email</label><input id="si-email" name="email" type="email" required autoComplete="username" />
              <label htmlFor="si-pass">Password</label><input id="si-pass" name="password" type="password" required autoComplete="current-password" />
              <div className="row"><span /><a href="#" onClick={(e) => { e.preventDefault(); show("forgot"); }}>Forgot password?</a></div>
              <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Please wait…" : "Sign in"}</button>
            </form>
          )}
          {panel === "forgot" && (
            <form onSubmit={forgot} key="forgot">
              <p className="muted" style={{ fontSize: ".9rem" }}>Enter your account email and we&apos;ll send you a link to set a new password.</p>
              <label htmlFor="fp-email">Email</label><input id="fp-email" name="email" type="email" required autoComplete="email" />
              {submit("Send reset link")}
              <div className="row"><a href="#" onClick={(e) => { e.preventDefault(); show("signin"); }}>Back to sign in</a><span /></div>
            </form>
          )}
          <Msg note={note} />
          {note?.link && <p style={{ textAlign: "center", marginTop: 8 }}><Link className="btn btn-outline btn-sm" href={note.link}>Go to the {note.link === LOGIN_PATH.student ? "Student" : note.link === LOGIN_PATH.parent ? "Parent" : "Teacher"} login</Link></p>}
          <p style={{ fontSize: ".88rem", color: "var(--muted)", marginTop: 20, textAlign: "center" }}>
            {role === "teacher"
              ? <>Teacher accounts are created by the AEH admin. <Link href="/contact">Contact us</Link> if you need access.</>
              : role === "parent"
              ? <>Parent accounts are created by AEH Education Hub for parents of enrolled students. <Link href="/contact">Contact us</Link> to get yours.</>
              : <>New here? <Link href="/register">Register as a student</Link>. Your account is created once the admin approves your registration.</>}
          </p>
        </div>
      </div>
    </section>
  );
}
