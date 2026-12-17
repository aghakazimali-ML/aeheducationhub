"use client";

import { useState, type FormEvent } from "react";
import { courseName } from "@/lib/courses";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { ScheduleSlot } from "@/lib/types";
import { Empty, friendly, Loaded, Msg, must, useAsync, useBusy, type Note } from "./ui";

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

const hm = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export async function loadSlots(courses: string[]) {
  if (!courses.length) return [] as ScheduleSlot[];
  return must(await supabaseBrowser().from("class_schedule").select("*").in("course_id", courses).order("start_time")) as ScheduleSlot[];
}

/** Weekly timetable, Monday to Sunday, with a Join button per class. `links` holds each course's default class link. */
export function WeekView({ slots, links = {} }: { slots: ScheduleSlot[]; links?: Record<string, string | null | undefined> }) {
  const todayIdx = new Date().getDay();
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
              return (
                <div className="tt-slot" key={s.id}>
                  <div>
                    <b>{courseName(s.course_id)}</b>
                    <span className="muted">{hm(s.start_time)} – {hm(s.end_time)}{s.note ? ` · ${s.note}` : ""}</span>
                  </div>
                  {url ? <a className="btn btn-primary btn-sm" href={url} target="_blank" rel="noopener noreferrer">Join</a> : <span className="muted" style={{ fontSize: ".8rem" }}>Link coming soon</span>}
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
    const start = String(f.get("start")), end = String(f.get("end")), url = String(f.get("meet_url")).trim();
    if (end <= start) return setNote({ text: "The end time must be after the start time.", error: true });
    if (url && !/^https:\/\//i.test(url)) return setNote({ text: "The link must start with https://", error: true });
    run(async () => {
      const { error } = await supabaseBrowser().from("class_schedule").insert({
        course_id: course, weekday: Number(f.get("weekday")), start_time: start, end_time: end, meet_url: url || null, note: String(f.get("note")).trim() || null,
      });
      if (error) return setNote({ text: friendly(error), error: true });
      setNote({ text: "Class added to the timetable." });
      form.reset();
      q.reload(); onChange?.();
    });
  };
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
                <div><b>{DAYS[s.weekday]} · {hm(s.start_time)} – {hm(s.end_time)}</b><p>{s.meet_url ? "Own Google Meet link" : "Uses the course class link"}{s.note ? ` · ${s.note}` : ""}</p></div>
                <button className="btn btn-outline btn-sm" type="button" disabled={busy} onClick={() => remove(s.id)}>Remove</button>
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
          <div><label htmlFor="t-url">Google Meet link (optional)</label><input id="t-url" name="meet_url" type="url" placeholder="https://meet.google.com/…" /></div>
          <div><label htmlFor="t-note">Topic or note (optional)</label><input id="t-note" name="note" maxLength={200} placeholder="e.g. Calculus – Integration" /></div>
        </div>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Please wait…" : "Add class"}</button>
        <Msg note={note} />
      </form>
    </div>
  );
}
