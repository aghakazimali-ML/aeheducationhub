// Admin tools for live classes. Only signed-in admins may call it.
//   { action: "send", courses: [{ id, name }], link, title?, message?, save_as_default? }
//     Posts the link as an announcement in each chosen class and emails every active student enrolled in them.
//   { action: "test" }  emails the calling admin, to check that email sending works.
//   { action: "status" } says whether email sending is configured.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { studentEmails } from "../_shared/people.ts";
import { button, esc, layout, mailProvider, platformOf, sendMail, sendToMany, SITE_URL } from "../_shared/mail.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false },
  });
  const { data: u } = await caller.auth.getUser();
  if (!u.user) return json({ error: "Please sign in again." }, 401);
  const { data: me } = await caller.from("profiles").select("role, email").eq("id", u.user.id).maybeSingle();
  if (me?.role !== "admin") return json({ error: "Only admins can send class links." }, 403);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }

  if (body.action === "status") return json({ provider: mailProvider });

  if (body.action === "test") {
    const to = me.email || u.user.email!;
    try {
      await sendMail({ to: [to], subject: "Test email from AEH Education Hub", html: layout("Email is working", "AEH Education Hub", `<p>This test was sent from the admin portal. Registration alerts, class links and class reminders will be sent the same way.</p>`) });
      return json({ ok: true, to, provider: mailProvider });
    } catch (e) {
      return json({ error: (e as Error).message, provider: mailProvider }, 400);
    }
  }

  if (body.action !== "send") return json({ error: "Unknown action." }, 400);
  const link = String(body.link ?? "").trim();
  if (!/^https:\/\/\S+$/i.test(link) || link.length > 500) return json({ error: "Paste a full class link that starts with https://" }, 400);
  const courses = (Array.isArray(body.courses) ? body.courses : [])
    .map((c) => ({ id: String((c as Record<string, unknown>).id ?? "").slice(0, 120), name: String((c as Record<string, unknown>).name ?? "").slice(0, 160) }))
    .filter((c) => c.id);
  if (!courses.length) return json({ error: "Choose at least one class." }, 400);
  if (courses.length > 80) return json({ error: "Choose 80 classes or fewer at a time." }, 400);
  const platform = platformOf(link);
  const title = String(body.title ?? "").trim().slice(0, 140) || `Live class link (${platform})`;
  const message = String(body.message ?? "").trim().slice(0, 2000);
  const ids = courses.map((c) => c.id);

  // Announcements and the default link are written as the admin, so row-level security still applies.
  const announcement = `${message ? message + "\n\n" : ""}Join on ${platform}: ${link}`;
  const { error: aErr } = await caller.from("announcements").insert(ids.map((course_id) => ({ course_id, title, body: announcement, author_id: u.user!.id })));
  if (aErr) return json({ error: "Could not post the announcement: " + aErr.message }, 400);
  if (body.save_as_default) {
    const { error } = await caller.from("course_settings").upsert(ids.map((course_id) => ({ course_id, meeting_url: link, updated_at: new Date().toISOString() })));
    if (error) return json({ error: "Posted, but could not save the default link: " + error.message }, 400);
  }

  // Looking up student emails uses the service role, which reads every enrolled profile in one go.
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const emails = await studentEmails(db, ids);

  const names = courses.map((c) => c.name || c.id);
  const log = { kind: "class_link", course_ids: ids, title, link, sent_by: u.user.id };
  if (!emails.length) {
    await db.from("notification_log").insert({ ...log, status: "no_recipients" });
    return json({ ok: true, posted: ids.length, emailed: 0, note: "Posted in the portal. No active students are enrolled in these classes yet, so no emails were sent." });
  }
  if (!mailProvider) {
    await db.from("notification_log").insert({ ...log, status: "not_configured" });
    return json({ ok: true, posted: ids.length, emailed: 0, note: "Posted in the portal. Emails were not sent because email isn't set up yet." });
  }
  const html = layout(title, names.join(", "),
    `${message ? `<p style="white-space:pre-wrap">${esc(message)}</p>` : `<p>Your live class link is ready.</p>`}
     ${button(link, `Join on ${platform}`)}
     <p style="font-size:12px;color:#746967">Or copy this link: ${esc(link)}<br>You can also find it in your <a href="${SITE_URL}/portal/student/timetable" style="color:#b87988">student portal</a>.</p>`);
  try {
    const emailed = await sendToMany(emails, { subject: `${title} · ${names.length === 1 ? names[0] : "AEH Education Hub"}`, html });
    await db.from("notification_log").insert({ ...log, status: "sent", recipients: emailed });
    return json({ ok: true, posted: ids.length, emailed });
  } catch (e) {
    await db.from("notification_log").insert({ ...log, status: "failed", error: (e as Error).message.slice(0, 500) });
    return json({ error: "Posted in the portal, but the emails failed: " + (e as Error).message }, 400);
  }
});
