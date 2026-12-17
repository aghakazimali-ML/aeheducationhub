"use client";

import { useState, type FormEvent } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useMe } from "./context";
import { friendly, Msg, useBusy, type Note } from "./ui";

export function ProfilePage() {
  const { me, setMe } = useMe();
  const [n1, setN1] = useState<Note>(null);
  const [n2, setN2] = useState<Note>(null);
  const [b1, run1] = useBusy();
  const [b2, run2] = useBusy();

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const full_name = String(f.get("full_name")).trim(), phone = String(f.get("phone")).trim() || null;
    run1(async () => {
      const { error } = await supabaseBrowser().from("profiles").update({ full_name, phone }).eq("id", me.id);
      if (error) return setN1({ text: friendly(error), error: true });
      setMe({ ...me, full_name, phone });
      setN1({ text: "Profile saved." });
    });
  };

  const changePassword = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    if (f.get("password") !== f.get("confirm")) return setN2({ text: "The two passwords don't match.", error: true });
    run2(async () => {
      const { error } = await supabaseBrowser().auth.updateUser({ password: String(f.get("password")) });
      if (error) return setN2({ text: friendly(error), error: true });
      form.reset();
      setN2({ text: "Password updated." });
    });
  };

  return (
    <>
      <h2>My Profile</h2>
      <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={save}>
        <div className="form-grid">
          <div><label htmlFor="p-name">Full name</label><input id="p-name" name="full_name" defaultValue={me.full_name ?? ""} required maxLength={120} /></div>
          <div><label htmlFor="p-phone">Phone / WhatsApp</label><input id="p-phone" name="phone" defaultValue={me.phone ?? ""} maxLength={40} /></div>
          <div className="full"><label htmlFor="p-email">Email</label><input id="p-email" value={me.email} disabled /></div>
        </div>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 16 }} disabled={b1}>{b1 ? "Please wait…" : "Save changes"}</button>
        <Msg note={n1} />
      </form>
      <h2 style={{ marginTop: 34 }}>Change Password</h2>
      <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={changePassword}>
        <div className="form-grid">
          <div><label htmlFor="p-pass">New password</label><input id="p-pass" name="password" type="password" minLength={8} required autoComplete="new-password" /></div>
          <div><label htmlFor="p-confirm">Confirm new password</label><input id="p-confirm" name="confirm" type="password" minLength={8} required autoComplete="new-password" /></div>
        </div>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 16 }} disabled={b2}>{b2 ? "Please wait…" : "Update password"}</button>
        <Msg note={n2} />
      </form>
    </>
  );
}
