// Emails a reminder before each class in the weekly timetable.
// pg_cron calls this every 5 minutes (see the live_classes_and_reminders migration). It ignores the request:
// it finds classes starting within their reminder window (Pakistan time), claims each one in notification_log
// (one row per class per day), and only then emails, so repeated or outside calls can't send duplicates.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { button, esc, layout, mailProvider, platformOf, sendToMany, SITE_URL } from "../_shared/mail.ts";
import { studentEmails } from "../_shared/people.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const hm = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const minutesOf = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

type Slot = { id: number; course_id: string; course_name: string | null; weekday: number; start_time: string; end_time: string; meet_url: string | null; note: string | null; remind_minutes: number };

Deno.serve(async () => {
  if (!mailProvider) return Response.json({ sent: 0, configured: false });

  // Pakistan Standard Time is UTC+5 all year (no daylight saving).
  const pk = new Date(Date.now() + 5 * 3600_000);
  const weekday = pk.getUTCDay(), now = pk.getUTCHours() * 60 + pk.getUTCMinutes(), today = pk.toISOString().slice(0, 10);

  const { data: slots, error } = await db.from("class_schedule").select("*").eq("weekday", weekday).not("remind_minutes", "is", null);
  if (error) { console.error(error.message); return Response.json({ error: error.message }, { status: 500 }); }
  const due = (slots as Slot[]).filter((s) => { const start = minutesOf(s.start_time); return now >= start - s.remind_minutes && now < start; });

  let sent = 0;
  for (const s of due) {
    // Claim this class for today; if the row already exists, it was handled by an earlier run.
    const { data: claim } = await db.from("notification_log")
      .insert({ kind: "reminder", slot_id: s.id, class_date: today, course_ids: [s.course_id], title: s.course_name ?? s.course_id })
      .select("id").maybeSingle();
    if (!claim) continue;

    const { data: setting } = await db.from("course_settings").select("meeting_url").eq("course_id", s.course_id).maybeSingle();
    const link = s.meet_url || setting?.meeting_url || null;
    const emails = await studentEmails(db, [s.course_id], true);
    if (!emails.length) { await db.from("notification_log").update({ status: "no_recipients", link }).eq("id", claim.id); continue; }

    const name = s.course_name || s.course_id;
    const startsIn = minutesOf(s.start_time) - now;
    const html = layout(`${name} starts at ${hm(s.start_time)}`, `Today · ${hm(s.start_time)} – ${hm(s.end_time)} (Pakistan time)`,
      `<p>Your live class starts in about <b>${startsIn} minute${startsIn === 1 ? "" : "s"}</b>.${s.note ? `<br>Topic: ${esc(s.note)}` : ""}</p>
       ${link ? button(link, `Join on ${platformOf(link)}`) + `<p style="font-size:12px;color:#746967">Or copy this link: ${esc(link)}</p>`
              : `<p>The class link will be shared in your <a href="${SITE_URL}/portal/student/timetable" style="color:#b87988">student portal</a>.</p>`}`);
    try {
      const n = await sendToMany(emails, { subject: `Reminder: ${name} at ${hm(s.start_time)} today`, html });
      await db.from("notification_log").update({ status: "sent", recipients: n, link }).eq("id", claim.id);
      sent += n;
    } catch (e) {
      console.error(`Reminder for slot ${s.id} failed:`, (e as Error).message);
      await db.from("notification_log").update({ status: "failed", error: (e as Error).message.slice(0, 500), link }).eq("id", claim.id);
    }
  }
  return Response.json({ due: due.length, sent, configured: true });
});
