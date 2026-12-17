"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { submitContact, submitRegistration, type FormState } from "@/app/actions";
import { CATEGORIES, COURSES } from "@/content/courses";
import { WORKSHOPS } from "@/content/workshops";

function Honeypot() {
  return (
    <div className="honeypot" aria-hidden="true">
      <label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
    </div>
  );
}

function useResetOnSuccess(state: FormState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return ref;
}

// Submits through the action without React's automatic form reset, so a failed send keeps what was typed.
const submitWith = (action: (f: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  startTransition(() => action(data));
};

function Status({ state }: { state: FormState }) {
  return (
    <div className={`form-msg${state ? " show" : ""}${state && !state.ok ? " error" : ""}`} role="status">
      {state?.message}
    </div>
  );
}

export function ContactForm() {
  const [state, action, pending] = useActionState(submitContact, null);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} className="card form-card" onSubmit={submitWith(action)} style={{ width: "100%" }}>
      <Honeypot />
      <div className="form-grid">
        <div><label htmlFor="c-name">Full name *</label><input id="c-name" name="name" required maxLength={120} /></div>
        <div><label htmlFor="c-email">Email *</label><input id="c-email" name="email" type="email" required maxLength={200} /></div>
        <div><label htmlFor="c-phone">Phone</label><input id="c-phone" name="phone" type="tel" maxLength={40} /></div>
        <div>
          <label htmlFor="c-subject">Subject</label>
          <select id="c-subject" name="subject">
            <option>Course enquiry</option><option>Fees & payment</option><option>Workshops</option><option>Teaching at AEH</option><option>Other</option>
          </select>
        </div>
        <div className="full"><label htmlFor="c-msg">Message *</label><textarea id="c-msg" name="message" rows={5} required maxLength={5000} /></div>
      </div>
      <button className="btn btn-primary" type="submit" style={{ marginTop: 18 }} disabled={pending}>{pending ? "Sending…" : "Send Message"}</button>
      <Status state={state} />
    </form>
  );
}

export function RegisterForm() {
  const params = useSearchParams();
  const pre = params.get("course") ?? params.get("workshop") ?? "";
  const preCourse = COURSES.find((c) => c.id === pre);
  const valid = !!preCourse || WORKSHOPS.some((w) => w.id === pre && !w.completed);
  const [level, setLevel] = useState<string>(preCourse?.category ?? "");
  const [state, action, pending] = useActionState(submitRegistration, null);
  const ref = useResetOnSuccess(state);
  const shown = CATEGORIES.filter((c) => !level || level === "workshop" || c.id === level);
  return (
    <form ref={ref} className="card form-card" onSubmit={submitWith(action)}>
      <Honeypot />
      <h2>Create your registration</h2>
      <p className="muted">An admin will review it, confirm your fee and create your student account before you can log in.</p>
      <div className="form-grid">
        <div><label htmlFor="r-name">Full name <span className="req">*</span></label><input id="r-name" name="name" required maxLength={120} autoComplete="name" /></div>
        <div><label htmlFor="r-parent">Parent / guardian name</label><input id="r-parent" name="parent" maxLength={120} /></div>
        <div><label htmlFor="r-email">Email <span className="req">*</span></label><input id="r-email" name="email" type="email" required maxLength={200} autoComplete="email" /></div>
        <div><label htmlFor="r-phone">Phone / WhatsApp <span className="req">*</span></label><input id="r-phone" name="phone" type="tel" required maxLength={40} autoComplete="tel" placeholder="03xx xxxxxxx" /></div>
        <div>
          <label htmlFor="r-class">Education level <span className="req">*</span></label>
          <select id="r-class" name="level" required value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">Choose your level…</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value="workshop">Workshop only</option>
          </select>
        </div>
        <div><label htmlFor="r-city">City / country</label><input id="r-city" name="city" maxLength={120} /></div>
        <div className="full">
          <label htmlFor="reg-course">Course selection <span className="req">*</span></label>
          <select key={level} id="reg-course" name="course" required defaultValue={valid && (!preCourse || !level || preCourse.category === level) ? pre : ""}>
            <option value="">Choose a course…</option>
            {level !== "workshop" && shown.map((cat) => (
              <optgroup key={cat.id} label={cat.name}>
                {COURSES.filter((c) => c.category === cat.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </optgroup>
            ))}
            {(!level || level === "workshop") && (
              <optgroup label="Workshops">
                {WORKSHOPS.filter((w) => !w.completed).map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}
              </optgroup>
            )}
          </select>
        </div>
        <div>
          <label htmlFor="r-time">Preferred class time</label>
          <select id="r-time" name="time"><option>Morning</option><option>Afternoon</option><option>Evening</option><option>Weekend</option></select>
        </div>
        <div>
          <label htmlFor="r-how">How did you hear about us?</label>
          <select id="r-how" name="source"><option>Instagram</option><option>Facebook</option><option>WhatsApp</option><option>Friend or family</option><option>School</option><option>Search engine</option><option>Other</option></select>
        </div>
        <div className="full"><label htmlFor="r-notes">Anything we should know?</label><textarea id="r-notes" name="notes" rows={3} maxLength={2000} /></div>
      </div>
      <button className="btn btn-primary btn-lg" type="submit" style={{ marginTop: 18 }} disabled={pending}>{pending ? "Sending…" : "Submit Registration"}</button>
      <p className="muted" style={{ fontSize: ".82rem", margin: "12px 0 0" }}>By registering you agree to our <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>.</p>
      <Status state={state} />
    </form>
  );
}

export function WorkshopForm({ id, disabled }: { id: string; disabled?: boolean }) {
  const [state, action, pending] = useActionState(submitRegistration, null);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} className="form-card" onSubmit={submitWith(action)}>
      <Honeypot />
      <input type="hidden" name="course" value={id} />
      <input type="hidden" name="level" value="workshop" />
      <div className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
        <div><label htmlFor="w-name">Full name <span className="req">*</span></label><input id="w-name" name="name" required maxLength={120} autoComplete="name" /></div>
        <div><label htmlFor="w-email">Email <span className="req">*</span></label><input id="w-email" name="email" type="email" required maxLength={200} autoComplete="email" /></div>
        <div><label htmlFor="w-phone">Phone / WhatsApp <span className="req">*</span></label><input id="w-phone" name="phone" type="tel" required maxLength={40} autoComplete="tel" /></div>
      </div>
      <button className="btn btn-primary btn-block" type="submit" style={{ marginTop: 16 }} disabled={pending || disabled}>{disabled ? "Workshop full" : pending ? "Sending…" : "Register for Workshop"}</button>
      <Status state={state} />
    </form>
  );
}
