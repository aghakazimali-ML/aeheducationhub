"use client";

import { useState, type FormEvent } from "react";
import { courseName } from "@/lib/courses";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { ScheduleSlot } from "@/lib/types";
import { googleCalendarLink, icsFile, inWords, joinLabel, minutesOf, nextClass, pkNow, platformOf, REMINDER_CHOICES, reminderLabel } from "@/lib/live";
import { Empty, friendly, Loaded, Msg, must, useAsync, useBusy, type Note } from "./ui";

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

export const hm = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export async function loadSlots(courses: string[]) {
  if (!courses.length) return [] as ScheduleSlot[];
  return must(await supabaseBrowser().from("class_schedule").select("*").in("course_id", courses).order("start_time")) as ScheduleSlot[];
}

/** Weekly timetable, Monday to Sunday, with a Join button per class. `links` holds each course's default class link. */
type Links = Record<string, string | null | undefined>;

/** Opens the class link. For students it also marks them present (counted only during class time). */
export function JoinButton({ slot, url, track, big }: { slot: ScheduleSlot; url: string; track?: boolean; big?: boolean }) {
  const join = () => {
    // The request only runs once awaited, so start it here and ignore the result: the class opens either way.
    if (track) supabaseBrowser().rpc("record_class_join", { slot: slot.id }).then(() => {}, () => {});
  };
  return <a className={`btn btn-primary${big ? "" : " btn-sm"}`} href={url} target="_blank" rel="noopener noreferrer" onClick={join} onAuxClick={join}>{joinLabel(url)}</a>;
}

const CalIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4M12 13v5M9.5 15.5h5" />
  </svg>
);

/** Downloads every class as a weekly repeating event (works with Google, Apple and Outlook calendars). */
export function CalendarExport({ slots, links = {} }: { slots: ScheduleSlot[]; links?: Links }) {
  if (!slots.length) return null;
  const download = () => {
    const ics = icsFile(slots.map((slot) => ({ slot, title: courseName(slot.course_id), url: slot.meet_url || links[slot.course_id] })));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    a.download = "aeh-classes.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <button className="btn btn-outline btn-sm" type="button" onClick={download} title="Adds every class to your phone or computer calendar, repeating each week, with a reminder 15 minutes before">
      <CalIcon /> Add all classes to my calendar
    </button>
  );
}

export function WeekView({ slots, links = {}, track }: { slots: ScheduleSlot[]; links?: Links; track?: boolean }) {
  const { weekday: todayIdx, minutes: nowMin } = pkNow();
  if (!slots.length) return <Empty title="No classes scheduled yet">Your timetable will appear here once class times are set.</Empty>;
  return (
    <div className="timetable">
      {ORDER.map((d) => {
        const list = slots.filter((s) => s.weekday === d);
        return (
          <section key={d} className={`tt-day card${d === todayIdx ? " today" : ""}`} aria-label={DAYS[d]}>
            <h3>{DAYS[d]}{d === todayIdx && <span className="pill good" style={{ marginLeft: 8 }}>Today</span>}</h3>
            {list.length ? list.map((s) => {
              const url = s.meet_url || links[s.course_id];
              const live = d === todayIdx && nowMin >= minutesOf(s.start_time) && nowMin < minutesOf(s.end_time);
              return (
                <div className={`tt-slot${live ? " live" : ""}`} key={s.id}>
                  <div>
                    <b>{courseName(s.course_id)}{live && <span className="pill live-pill" style={{ marginLeft: 6 }}>Live now</span>}</b>
                    <span className="muted">{hm(s.start_time)} – {hm(s.end_time)}{url ? ` · ${platformOf(url)}` : ""}{s.note ? ` · ${s.note}` : ""}</span>
                  </div>
                  <div className="tt-actions">
                    <a className="icon-link" href={googleCalendarLink(s, courseName(s.course_id), url)} target="_blank" rel="noopener noreferrer" title="Add to Google Calendar (repeats weekly)" aria-label={`Add ${courseName(s.course_id)} to Google Calendar`}><CalIcon /></a>
                    {url ? <JoinButton slot={s} url={url} track={track} /> : <span className="muted" style={{ fontSize: ".8rem" }}>Link coming soon</span>}
                  </div>
                </div>
              );
            }) : <p className="muted" style={{ margin: 0, fontSize: ".85rem" }}>No classes</p>}
          </section>
        );
      })}
    </div>
  );
}

/** Lets a teacher or admin add and remove weekly class slots for one course. */
export function ScheduleEditor({ course, onChange }: { course: string; onChange?: () => void }) {
  const q = useAsync(() => loadSlots([course]), [course]);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();

  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const start = String(f.get("start")), end = String(f.get("end")), url = String(f.get("meet_url")).trim(), remind = String(f.get("remind"));
    if (end <= start) return setNote({ text: "The end time must be after the start time.", error: true });
    if (url && !/^https:\/\//i.test(url)) return setNote({ text: "The link must start with https://", error: true });
    run(async () => {
      const { error } = await supabaseBrowser().from("class_schedule").insert({
        course_id: course, course_name: courseName(course), weekday: Number(f.get("weekday")), start_time: start, end_time: end,
        meet_url: url || null, note: String(f.get("note")).trim() || null, remind_minutes: remind ? Number(remind) : null,
      });
      if (error) return setNote({ text: friendly(error), error: true });
      setNote({ text: "Class added to the timetable." });
      form.reset();
      q.reload(); onChange?.();
    });
  };
  const setReminder = (id: number, v: string) => run(async () => {
    const { error } = await supabaseBrowser().from("class_schedule").update({ remind_minutes: v ? Number(v) : null }).eq("id", id);
    if (error) return setNote({ text: friendly(error), error: true });
    setNote({ text: v ? `Students will be emailed ${v} minutes before this class.` : "Email reminder turned off for this class." });
    q.reload(); onChange?.();
  });
  const remove = (id: number) => run(async () => {
    const { error } = await supabaseBrowser().from("class_schedule").delete().eq("id", id);
    if (error) return setNote({ text: friendly(error), error: true });
    setNote({ text: "Class removed." });
    q.reload(); onChange?.();
  });

  return (
    <div className="card" style={{ marginTop: 22 }}>
      <h3>Weekly classes for {courseName(course)}</h3>
      <Loaded q={q}>
        {(slots) => slots.length ? (
          <ul className="resource-list" style={{ marginBottom: 18 }}>
            {slots.sort((a, b) => ORDER.indexOf(a.weekday) - ORDER.indexOf(b.weekday) || a.start_time.localeCompare(b.start_time)).map((s) => (
              <li className="resource" key={s.id}>
                <div><b>{DAYS[s.weekday]} · {hm(s.start_time)} – {hm(s.end_time)}</b><p>{s.meet_url ? `${platformOf(s.meet_url)} link` : "Uses the course class link"}{s.note ? ` · ${s.note}` : ""}</p></div>
                <div className="btn-row" style={{ alignItems: "center" }}>
                  <label className="sr-only" htmlFor={`rm-${s.id}`}>Email reminder</label>
                  <select id={`rm-${s.id}`} className="select-sm" value={s.remind_minutes ?? ""} disabled={busy} onChange={(e) => setReminder(s.id, e.target.value)} title="Email reminder to students">
                    {REMINDER_CHOICES.map((m) => <option key={m ?? "off"} value={m ?? ""}>{m ? `Remind ${m} min before` : "No reminder"}</option>)}
                  </select>
                  <button className="btn btn-outline btn-sm" type="button" disabled={busy} onClick={() => remove(s.id)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="muted">No weekly classes yet. Add the first one below.</p>}
      </Loaded>
      <form className="form-card" style={{ maxWidth: "none" }} onSubmit={add}>
        <div className="form-grid">
          <div><label htmlFor="t-day">Day</label><select id="t-day" name="weekday" defaultValue="1">{ORDER.map((d) => <option key={d} value={d}>{DAYS[d]}</option>)}</select></div>
          <div className="form-grid" style={{ gap: 10 }}>
            <div><label htmlFor="t-start">Starts</label><input id="t-start" name="start" type="time" required defaultValue="16:00" /></div>
            <div><label htmlFor="t-end">Ends</label><input id="t-end" name="end" type="time" required defaultValue="17:00" /></div>
          </div>
          <div><label htmlFor="t-url">Google Meet or Zoom link (optional)</label><input id="t-url" name="meet_url" type="url" placeholder="https://meet.google.com/… or https://zoom.us/j/…" /></div>
          <div><label htmlFor="t-note">Topic or note (optional)</label><input id="t-note" name="note" maxLength={200} placeholder="e.g. Calculus – Integration" /></div>
          <div>
            <label htmlFor="t-remind">Email reminder to students</label>
            <select id="t-remind" name="remind" defaultValue="15">{REMINDER_CHOICES.map((m) => <option key={m ?? "off"} value={m ?? ""}>{reminderLabel(m)}</option>)}</select>
          </div>
        </div>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Please wait…" : "Add class"}</button>
        <Msg note={note} />
      </form>
    </div>
  );
}

/** The class happening now, or the next one, with a Join button. Hidden when there are no classes. */
export function NextClass({ slots, links = {}, track }: { slots: ScheduleSlot[]; links?: Links; track?: boolean }) {
  const n = nextClass(slots);
  if (!n) return null;
  const url = n.slot.meet_url || links[n.slot.course_id];
  return (
    <div className={`card next-class${n.live ? " live" : ""}`}>
      <div>
        <span className="eyebrow">{n.live ? "Live now" : `Next class · ${inWords(n.in)}`}</span>
        <h3>{courseName(n.slot.course_id)}</h3>
        <p className="muted">{DAYS[n.slot.weekday]} · {hm(n.slot.start_time)} – {hm(n.slot.end_time)} (Pakistan time){n.slot.note ? ` · ${n.slot.note}` : ""}</p>
      </div>
      {url
        ? <JoinButton slot={n.slot} url={url} track={track} big />
        : <span className="muted">Link coming soon</span>}
    </div>
  );
}
