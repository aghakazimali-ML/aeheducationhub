"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendly, Msg, useBusy, type Note } from "./ui";

export function ResetPassword() {
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();

  useEffect(() => {
    supabaseBrowser().auth.getUser().then(({ data }) => setReady(!!data.user));
  }, []);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("confirm")) return setNote({ text: "The two passwords don't match.", error: true });
    run(async () => {
      const { error } = await supabaseBrowser().auth.updateUser({ password: String(f.get("password")) });
      if (error) return setNote({ text: friendly(error), error: true });
      setNote({ text: "Password updated. Taking you to your portal…" });
      setTimeout(() => { router.replace("/portal"); router.refresh(); }, 1200);
    });
  };

  return (
    <section className="section">
      <div className="container">
        <div className="card form-card" style={{ maxWidth: 480 }}>
          <h2>Set a New Password</h2>
          {ready === null && <p className="muted">Checking your reset link…</p>}
          {ready === false && <p className="muted">This reset link is invalid or has expired. Please request a new one from the login page.</p>}
          {ready && (
            <form onSubmit={submit}>
              <label htmlFor="rp-pass">New password (at least 8 characters)</label>
              <input id="rp-pass" name="password" type="password" minLength={8} required autoComplete="new-password" />
              <label htmlFor="rp-confirm" style={{ marginTop: 12 }}>Confirm new password</label>
              <input id="rp-confirm" name="confirm" type="password" minLength={8} required autoComplete="new-password" />
              <button className="btn btn-primary" type="submit" style={{ marginTop: 18 }} disabled={busy}>{busy ? "Please wait…" : "Save new password"}</button>
              <Msg note={note} />
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
