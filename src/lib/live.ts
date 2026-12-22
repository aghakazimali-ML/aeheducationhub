import type { ScheduleSlot } from "./types";

/** Which video platform a class link opens. */
export const platformOf = (url?: string | null) =>
  !url ? "" : /zoom\.us\//i.test(url) ? "Zoom" : /meet\.google\.com\//i.test(url) ? "Google Meet" : /teams\.(microsoft|live)\.com\//i.test(url) ? "Teams" : "class";

export const joinLabel = (url?: string | null) => `Join ${platformOf(url) || "class"}`;

export const REMINDER_CHOICES = [null, 5, 10, 15, 30, 60] as const;
export const reminderLabel = (m: number | null) => (m ? `${m} min before` : "Off");

/** Class times are in Pakistan time (UTC+5, no daylight saving), wherever the viewer is. */
export function pkNow(at = Date.now()) {
  const pk = new Date(at + 5 * 3600_000);
  return { weekday: pk.getUTCDay(), minutes: pk.getUTCHours() * 60 + pk.getUTCMinutes(), date: pk.toISOString().slice(0, 10) };
}

export const minutesOf = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

/** The class that is live now, or else the next one this week, with minutes until it starts (0 when live). */
export function nextClass(slots: ScheduleSlot[], at = Date.now()) {
  const { weekday, minutes } = pkNow(at);
  let best: { slot: ScheduleSlot; in: number; live: boolean } | null = null;
  for (const s of slots) {
    const start = minutesOf(s.start_time), end = minutesOf(s.end_time);
    const days = (s.weekday - weekday + 7) % 7;
    const live = days === 0 && minutes >= start && minutes < end;
    let wait = days * 1440 + start - minutes;
    if (!live && wait < 0) wait += 7 * 1440;
    const cand = { slot: s, in: live ? 0 : wait, live };
    if (!best || cand.in < best.in) best = cand;
  }
  return best;
}

export function inWords(min: number) {
  if (min < 60) return `in ${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (h < 24) return `in ${h} h${m ? ` ${m} min` : ""}`;
  const d = Math.floor(h / 24);
  return `in ${d} day${d === 1 ? "" : "s"}`;
}
