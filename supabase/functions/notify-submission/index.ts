// Emails AEH Education Hub about new registrations and contact messages.
// Called by a database trigger after each insert. It ignores the request body and sends every
// submission whose notified_at is still empty, so a direct call can't send fake or duplicate alerts,
// and submissions made before email was configured are sent once it is.
//
// Secrets (Supabase dashboard → Edge Functions → Secrets):
//   RESEND_API_KEY  API key from resend.com
//   ALERT_EMAIL     where alerts go; several addresses may be separated by commas
//   ALERT_FROM      optional sender, e.g. "AEH Website <alerts@yourdomain.com>" (needs a verified domain in Resend)
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const ALERT_EMAIL = Deno.env.get("ALERT_EMAIL");
const ALERT_FROM = Deno.env.get("ALERT_FROM") || "AEH Website <onboarding@resend.dev>";
const DASHBOARD = "https://supabase.com/dashboard/project/gyhzohizsifqhpfsoimg/editor";

type Row = Record<string, string | number | null>;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const TABLES = {
  registrations: {
    subject: (r: Row) => `New registration: ${r.student_name} — ${r.course_name || r.course_id}`,
    title: "New course registration",
    fields: [["Student", "student_name"], ["Parent / guardian", "parent_name"], ["Course", "course_name"], ["Class / grade", "class_level"],
      ["Email", "email"], ["Phone / WhatsApp", "phone"], ["City", "city"], ["Preferred time", "preferred_time"], ["Heard about us", "source"], ["Notes", "notes"]],
  },
  contact_messages: {
    subject: (r: Row) => `New message from ${r.name}: ${r.subject || "Contact form"}`,
    title: "New contact message",
    fields: [["Name", "name"], ["Email", "email"], ["Phone", "phone"], ["Subject", "subject"], ["Message", "message"]],
  },
} as const;

function html(table: keyof typeof TABLES, r: Row) {
  const t = TABLES[table];
  const rows = t.fields.filter(([, k]) => r[k]).map(([label, k]) =>
    `<tr><td style="padding:8px 12px;color:#6f5f61;vertical-align:top;white-space:nowrap">${label}</td><td style="padding:8px 12px;white-space:pre-wrap">${esc(r[k])}</td></tr>`).join("");
  const when = new Date(String(r.created_at)).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "full", timeStyle: "short" });
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #f0d9d9;border-radius:12px;overflow:hidden">
    <div style="background:#4a1d24;color:#fff;padding:18px 22px"><b style="font-size:18px">${t.title}</b><br><span style="color:#e7d3a6;font-size:13px">AEH Education Hub · ${when} (PKT)</span></div>
    <table style="width:100%;border-collapse:collapse;font-size:14px;color:#1f1a1b">${rows}</table>
    <div style="padding:16px 22px;font-size:13px;color:#6f5f61">Reply to this email to answer ${esc(r.email)} directly. <a href="${DASHBOARD}" style="color:#b4606c">Open all submissions</a></div></div>`;
}

async function send(table: keyof typeof TABLES, r: Row) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: ALERT_FROM,
      to: ALERT_EMAIL!.split(",").map((s) => s.trim()).filter(Boolean),
      reply_to: String(r.email),
      subject: TABLES[table].subject(r).slice(0, 200),
      html: html(table, r),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

Deno.serve(async () => {
  if (!RESEND_API_KEY || !ALERT_EMAIL) {
    console.warn("Email alerts are not configured: set RESEND_API_KEY and ALERT_EMAIL. Submissions are kept and will be emailed once configured.");
    return Response.json({ sent: 0, configured: false });
  }
  let sent = 0, failed = 0;
  for (const table of Object.keys(TABLES) as (keyof typeof TABLES)[]) {
    const { data: pending, error } = await db.from(table).select("id").is("notified_at", null).order("id").limit(20);
    if (error) { console.error(table, error.message); failed++; continue; }
    for (const { id } of pending ?? []) {
      // Claim the row first so two calls at once can't email it twice.
      const { data: claimed } = await db.from(table).update({ notified_at: new Date().toISOString() }).eq("id", id).is("notified_at", null).select().maybeSingle();
      if (!claimed) continue;
      try {
        await send(table, claimed as Row);
        sent++;
      } catch (e) {
        console.error(`Alert for ${table} #${id} failed:`, (e as Error).message);
        await db.from(table).update({ notified_at: null }).eq("id", id); // retried on the next submission
        failed++;
      }
    }
  }
  return Response.json({ sent, failed, configured: true });
});
