"use client";

import { useMemo, useState, type FormEvent } from "react";
import { CATEGORIES, courseName, getCourses } from "@/lib/courses";
import { joinLabel, minutesOf, pkNow, platformOf, REMINDER_CHOICES, waLink } from "@/lib/live";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { NotificationLog, ScheduleSlot } from "@/lib/types";
import { hm } from "./Timetable";
import { DataTable, Empty, fmtDate, friendly, Loaded, Msg, must, useAsync, useBusy, WaIcon, type Note } from "./ui";

const sb = () => supabaseBrowser();

/** Calls the class-links Edge Function and turns its answer into a Note. */
async function callLinks(body: Record<string, unknown>) {
  const { data, error } = await sb().functions.invoke("class-links", { body });
  if (error) {
    let msg = error.message;
    try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* keep the generic message */ }
    return { error: msg } as Record<string, unknown>;
  }
  return data as Record<string, unknown>;
}

const STATUS: Record<NotificationLog["status"], [string, string]> = {
  sent: ["Sent", "good"], pending: ["Sending", "ok"], failed: ["Failed", "low"],
  no_recipients: ["No students", "ok"], not_configured: ["Email not set up", "low"],
};

function EmailStatus() {
  const q = useAsync(() => callLinks({ action: "status" }), []);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();
  const test = () => run(async () => {
    const r = await callLinks({ action: "test" });
    setNote(r.error ? { text: String(r.error), error: true } : { text: `Test email sent to ${r.to}. Check that inbox (and its spam folder).` });
  });
  return (
    <div className="card" style={{ marginBottom: 22 }}>
      <Loaded q={q}>
        {(s) => (
          <div className="next-class" style={{ margin: 0, border: 0, padding: 0 }}>
            <div>
              <span className="eyebrow">Email</span>
              <h3 style={{ margin: "4px 0" }}>{s.provider ? `Sending through ${s.provider === "gmail" ? "Gmail" : "Resend"}` : "Email isn't set up yet"}</h3>
              <p className="muted" style={{ margin: 0 }}>
                {s.provider
                  ? "Class links, class reminders and registration alerts are emailed automatically."
                  : "Links are still posted in the portal. To email them too, add GMAIL_APP_PASSWORD in Supabase → Edge Functions → Secrets (see the README)."}
              </p>
            </div>
            <button className="btn btn-outline btn-sm" type="button" disabled={busy || !s.provider} onClick={test}>{busy ? "Sending…" : "Send test email"}</button>
          </div>
        )}
      </Loaded>
      <Msg note={note} />
    </div>
  );
}

function SendLink({ counts, onSent }: { counts: Record<string, number>; onSent: () => void }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [onlyActive, setOnlyActive] = useState(true);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();
  const shown = useMemo(() => getCourses().filter((c) => !onlyActive || counts[c.id]), [counts, onlyActive]);
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const students = [...picked].reduce((n, id) => n + (counts[id] ?? 0), 0);

  const shareOnWhatsApp = (form: HTMLFormElement) => {
    const f = new FormData(form), link = String(f.get("link")).trim();
    if (!/^https:\/\/\S+$/i.test(link)) return setNote({ text: "Paste the class link first, then share it.", error: true });
    const title = String(f.get("title")).trim(), message = String(f.get("message")).trim();
    const classes = [...picked].map(courseName).join(", ");
    const text = [title || `Live class (${platformOf(link)})`, classes, message, `Join here: ${link}`, "— AEH Education Hub"].filter(Boolean).join("\n");
    window.open(waLink(text), "_blank", "noopener");
  };

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const link = String(f.get("link")).trim();
    if (!picked.size) return setNote({ text: "Tick at least one class.", error: true });
    if (!/^https:\/\/\S+$/i.test(link)) return setNote({ text: "Paste the full Google Meet or Zoom link, starting with https://", error: true });
    run(async () => {
      const r = await callLinks({
        action: "send", link, title: String(f.get("title")).trim(), message: String(f.get("message")).trim(),
        save_as_default: f.get("save") === "on", courses: [...picked].map((id) => ({ id, name: courseName(id) })),
      });
      if (r.error) return setNote({ text: String(r.error), error: true });
      setNote({ text: r.note ? String(r.note) : `Sent: posted in ${r.posted} class${r.posted === 1 ? "" : "es"} and emailed ${r.emailed} student${r.emailed === 1 ? "" : "s"}.` });
      form.reset(); setPicked(new Set()); onSent();
    });
  };

  return (
    <form className="card form-card" style={{ maxWidth: "none" }} onSubmit={send}>
      <h3>Send a live class link</h3>
      <p className="muted" style={{ marginTop: -4 }}>Choose the classes, paste the Google Meet or Zoom link, and send. Students see it in their portal and get it by email.</p>
      <div className="form-grid">
        <div><label htmlFor="lv-link">Class link *</label><input id="lv-link" name="link" type="url" required placeholder="https://meet.google.com/… or https://zoom.us/j/…" /></div>
        <div><label htmlFor="lv-title">Title (optional)</label><input id="lv-title" name="title" maxLength={140} placeholder="e.g. Physics revision class today at 5 PM" /></div>
      </div>
      <label htmlFor="lv-msg" style={{ marginTop: 12 }}>Message (optional)</label>
      <textarea id="lv-msg" name="message" rows={3} maxLength={2000} placeholder="Time, topic, what to bring…" />
      <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 400, marginTop: 10 }}>
        <input type="checkbox" name="save" style={{ width: "auto" }} /> Also save as the regular class link for these classes
      </label>

      <div className="row" style={{ marginTop: 16, alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <b>Classes ({picked.size} chosen{picked.size ? ` · ${students} student${students === 1 ? "" : "s"}` : ""})</b>
        <span className="btn-row">
          <label style={{ display: "flex", gap: 6, alignItems: "center", fontWeight: 400, margin: 0 }}>
            <input type="checkbox" checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} style={{ width: "auto" }} /> Only classes with students
          </label>
          <button className="btn btn-outline btn-sm" type="button" onClick={() => setPicked(new Set(shown.map((c) => c.id)))}>Select all shown</button>
          <button className="btn btn-outline btn-sm" type="button" onClick={() => setPicked(new Set())}>Clear</button>
        </span>
      </div>
      {shown.length ? CATEGORIES.map((cat) => {
        const list = shown.filter((c) => c.category === cat.id);
        return list.length ? (
          <div className="check-group" key={cat.id}>
            <h4>{cat.name}</h4>
            <div className="check-grid">
              {list.map((c) => (
                <label key={c.id}>
                  <input type="checkbox" checked={picked.has(c.id)} onChange={() => toggle(c.id)} />
                  <span>{c.name}<br /><small className="muted">{counts[c.id] ?? 0} student{counts[c.id] === 1 ? "" : "s"}</small></span>
                </label>
              ))}
            </div>
          </div>
        ) : null;
      }) : <p className="muted">No classes have active students yet. Untick &quot;Only classes with students&quot; to see every class.</p>}

      <div className="btn-row" style={{ marginTop: 18 }}>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Sending…" : "Send link"}</button>
        <button className="btn btn-wa" type="button" onClick={(e) => shareOnWhatsApp(e.currentTarget.form!)} title="Opens WhatsApp so you can post the link in a class group">
          <WaIcon /> Share on WhatsApp
        </button>
      </div>
      <Msg note={note} />
    </form>
  );
}

function TodayClasses({ slots, links, log, reload }: { slots: ScheduleSlot[]; links: Record<string, string | null>; log: NotificationLog[]; reload: () => void }) {
  const { weekday, minutes, date: dateKey } = pkNow();
  const [busy, run] = useBusy();
  const [note, setNote] = useState<Note>(null);
  const today = slots.filter((s) => s.weekday === weekday).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const setReminder = (id: number, v: string) => run(async () => {
    const { error } = await sb().from("class_schedule").update({ remind_minutes: v ? Number(v) : null }).eq("id", id);
    if (error) return setNote({ text: friendly(error), error: true });
    setNote(null); reload();
  });
  return (
    <>
      <h2 style={{ marginTop: 34 }}>Today&apos;s classes <small className="muted">{today.length}</small></h2>
      <p className="muted">Students get an email reminder before each class. Change or turn off a reminder here, or in Timetable.</p>
      {today.length ? (
        <DataTable heads={["Time (PKT)", "Class", "Link", "Reminder", "Status"]}>
          {today.map((s) => {
            const url = s.meet_url || links[s.course_id];
            const sent = log.find((l) => l.kind === "reminder" && l.slot_id === s.id && l.class_date === dateKey);
            const live = minutes >= minutesOf(s.start_time) && minutes < minutesOf(s.end_time);
            return (
              <tr key={s.id}>
                <td>{hm(s.start_time)} – {hm(s.end_time)}{live && <><br /><span className="pill live-pill">Live now</span></>}</td>
                <td>{courseName(s.course_id)}{s.note && <><br /><small className="muted">{s.note}</small></>}</td>
                <td>{url ? (
                  <span className="tt-actions" style={{ justifyContent: "flex-start" }}>
                    <a href={url} target="_blank" rel="noopener noreferrer">{joinLabel(url)}</a>
                    <a className="icon-link wa" target="_blank" rel="noopener noreferrer" title="Share on WhatsApp"
                      href={waLink(`${courseName(s.course_id)} class today at ${hm(s.start_time)} (Pakistan time).\nJoin here: ${url}\n\n— AEH Education Hub`)}><WaIcon /></a>
                  </span>
                ) : <span className="muted">No link yet</span>}</td>
                <td>
                  <select className="select-sm" aria-label="Reminder" value={s.remind_minutes ?? ""} disabled={busy} onChange={(e) => setReminder(s.id, e.target.value)}>
                    {REMINDER_CHOICES.map((m) => <option key={m ?? "off"} value={m ?? ""}>{m ? `${m} min before` : "Off"}</option>)}
                  </select>
                </td>
                <td>{sent ? <span className={`pill ${STATUS[sent.status][1]}`}>{STATUS[sent.status][0]}{sent.recipients ? ` · ${sent.recipients}` : ""}</span>
                  : s.remind_minutes ? <span className="muted">{minutes < minutesOf(s.start_time) ? "Scheduled" : "—"}</span> : <span className="muted">Off</span>}</td>
              </tr>
            );
          })}
        </DataTable>
      ) : <Empty title="No classes today">Add weekly classes under Timetable.</Empty>}
      <Msg note={note} />
    </>
  );
}

function History({ log }: { log: NotificationLog[] }) {
  return (
    <>
      <h2 style={{ marginTop: 34 }}>Recent notifications</h2>
      {log.length ? (
        <DataTable heads={["When", "Type", "Classes", "Link", "Status"]}>
          {log.slice(0, 40).map((l) => (
            <tr key={l.id}>
              <td>{fmtDate(l.created_at)}<br /><small className="muted">{new Date(l.created_at).toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" })}</small></td>
              <td>{l.kind === "reminder" ? "Class reminder" : "Class link"}{l.title && <><br /><small className="muted">{l.title}</small></>}</td>
              <td>{l.course_ids.map(courseName).join(", ")}</td>
              <td>{l.link ? <a href={l.link} target="_blank" rel="noopener noreferrer">{platformOf(l.link)}</a> : "—"}</td>
              <td><span className={`pill ${STATUS[l.status][1]}`} title={l.error ?? undefined}>{STATUS[l.status][0]}{l.recipients ? ` · ${l.recipients}` : ""}</span></td>
            </tr>
          ))}
        </DataTable>
      ) : <p className="muted">Nothing sent yet.</p>}
    </>
  );
}

export function AdminLive() {
  const q = useAsync(async () => {
    const [enr, slots, settings, log] = await Promise.all([
      sb().from("enrollments").select("course_id").eq("status", "active").then(must) as Promise<{ course_id: string }[]>,
      sb().from("class_schedule").select("*").then(must) as Promise<ScheduleSlot[]>,
      sb().from("course_settings").select("course_id, meeting_url").then(must) as Promise<{ course_id: string; meeting_url: string | null }[]>,
      sb().from("notification_log").select("*").order("created_at", { ascending: false }).limit(60).then(must) as Promise<NotificationLog[]>,
    ]);
    const counts: Record<string, number> = {};
    enr.forEach((e) => { counts[e.course_id] = (counts[e.course_id] ?? 0) + 1; });
    return { counts, slots, links: Object.fromEntries(settings.map((s) => [s.course_id, s.meeting_url])), log };
  }, []);
  return (
    <>
      <h2>Live Classes</h2>
      <p className="muted">Send Google Meet or Zoom links to the classes you choose, and see today&apos;s classes and reminders.</p>
      <EmailStatus />
      <Loaded q={q}>
        {(d) => (
          <>
            <SendLink counts={d.counts} onSent={q.reload} />
            <TodayClasses slots={d.slots} links={d.links} log={d.log} reload={q.reload} />
            <History log={d.log} />
          </>
        )}
      </Loaded>
    </>
  );
}
