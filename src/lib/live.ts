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

// ---------- WhatsApp ----------

/** A wa.me number from a Pakistani or international phone: "0300 1234567" → "923001234567". */
export function waNumber(phone?: string | null) {
  const d = (phone ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (!d) return "";
  if (d.startsWith("0")) return "92" + d.slice(1);
  if (d.length === 10 && d.startsWith("3")) return "92" + d; // 300 1234567
  return d;
}
/** Opens WhatsApp to a person, or to choose a chat when no phone is given. */
export const waLink = (text: string, phone?: string | null) => {
  const n = waNumber(phone);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
};

// ---------- Calendar ----------

const PK_OFFSET = 5 * 3600_000;
const ICS_DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Start and end (UTC ms) of the slot's next class: today if it hasn't ended yet, otherwise its next weekday. */
export function nextOccurrence(s: ScheduleSlot, at = Date.now()) {
  const { weekday, minutes } = pkNow(at);
  let days = (s.weekday - weekday + 7) % 7;
  if (days === 0 && minutes >= minutesOf(s.end_time)) days = 7;
  const pkMidnight = Math.floor((at + PK_OFFSET) / 86_400_000) * 86_400_000 + days * 86_400_000;
  const toUtc = (t: string) => pkMidnight + minutesOf(t) * 60_000 - PK_OFFSET;
  return { start: toUtc(s.start_time), end: toUtc(s.end_time) };
}

/** A Google Calendar "add event" link that repeats every week. */
export function googleCalendarLink(s: ScheduleSlot, title: string, url?: string | null) {
  const { start, end } = nextOccurrence(s);
  const details = [s.note, url ? `Join: ${url}` : "", "AEH Education Hub"].filter(Boolean).join("\n");
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${stamp(start)}/${stamp(end)}`, details, ctz: "Asia/Karachi", recur: "RRULE:FREQ=WEEKLY" });
  if (url) q.set("location", url);
  return `https://calendar.google.com/calendar/render?${q}`;
}

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** An .ics file with every class as a weekly event, for Apple Calendar, Outlook or Google. */
export function icsFile(slots: { slot: ScheduleSlot; title: string; url?: string | null }[]) {
  const now = stamp(Date.now());
  const events = slots.map(({ slot, title, url }) => {
    const { start, end } = nextOccurrence(slot);
    return [
      "BEGIN:VEVENT", `UID:aeh-slot-${slot.id}@aeheducationhub`, `DTSTAMP:${now}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAYS[slot.weekday]}`, `SUMMARY:${icsText(title)}`,
      ...(url ? [`URL:${url}`, `LOCATION:${icsText(url)}`] : []),
      `DESCRIPTION:${icsText([slot.note, url ? `Join: ${url}` : "", "AEH Education Hub"].filter(Boolean).join("\n"))}`,
      "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", `DESCRIPTION:${icsText(title)} starts in 15 minutes`, "END:VALARM",
      "END:VEVENT",
    ].join("\r\n");
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AEH Education Hub//Timetable//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:AEH classes", ...events, "END:VCALENDAR"].join("\r\n");
}
