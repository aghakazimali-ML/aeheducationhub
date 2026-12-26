// Sends email for AEH Education Hub. Used by notify-submission, class-links, class-reminders and announce-email.
//
// Two ways to send, set as Edge Function secrets (Supabase dashboard → Edge Functions → Secrets):
//   Gmail (recommended):  GMAIL_APP_PASSWORD   a Google "app password" for the academy's Gmail account
//                         GMAIL_USER           optional, defaults to the academy address below
//   Resend:               RESEND_API_KEY       and optionally ALERT_FROM, e.g. "AEH <alerts@yourdomain.com>"
// Gmail can email anyone (students too). Resend without a verified domain only reaches the Resend account's own address.
import nodemailer from "npm:nodemailer@6.9.16";

export const ACADEMY_EMAIL = "aeh.educationofficial@gmail.com";
export const SITE_URL = Deno.env.get("SITE_URL") || "https://aeheducationhub.vercel.app";

const GMAIL_USER = Deno.env.get("GMAIL_USER") || ACADEMY_EMAIL;
const GMAIL_APP_PASSWORD = Deno.env.get("GMAIL_APP_PASSWORD")?.replace(/\s+/g, "");
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const RESEND_FROM = Deno.env.get("ALERT_FROM") || "AEH Education Hub <onboarding@resend.dev>";

export const mailProvider = GMAIL_APP_PASSWORD ? "gmail" : RESEND_API_KEY ? "resend" : null;

export type Mail = { to?: string[]; bcc?: string[]; replyTo?: string; subject: string; html: string };

const gmail = GMAIL_APP_PASSWORD
  ? nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } })
  : null;

const clean = (list?: string[]) => [...new Set((list ?? []).map((s) => s.trim().toLowerCase()).filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)))];

/** Sends one email. Recipients in `bcc` never see each other. Throws if sending fails or nothing is configured. */
export async function sendMail(m: Mail) {
  const to = clean(m.to), bcc = clean(m.bcc);
  if (!to.length && !bcc.length) return;
  const subject = m.subject.replace(/[\r\n]+/g, " ").slice(0, 200);
  if (gmail) {
    await gmail.sendMail({ from: `"AEH Education Hub" <${GMAIL_USER}>`, to: to.length ? to : GMAIL_USER, bcc, replyTo: m.replyTo, subject, html: m.html });
    return;
  }
  if (RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: RESEND_FROM, to: to.length ? to : [ACADEMY_EMAIL], bcc: bcc.length ? bcc : undefined, reply_to: m.replyTo, subject, html: m.html }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    return;
  }
  throw new Error("Email is not configured: add GMAIL_APP_PASSWORD (or RESEND_API_KEY) in Supabase → Edge Functions → Secrets.");
}

/** Sends to many people in batches of 40 Bcc recipients. Returns how many addresses were emailed. */
export async function sendToMany(emails: string[], m: Omit<Mail, "to" | "bcc">) {
  const all = clean(emails);
  for (let i = 0; i < all.length; i += 40) await sendMail({ ...m, bcc: all.slice(i, i + 40) });
  return all.length;
}

export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export const platformOf = (url?: string | null) =>
  !url ? "" : /zoom\.us\//i.test(url) ? "Zoom" : /meet\.google\.com\//i.test(url) ? "Google Meet" : /teams\.(microsoft|live)\.com\//i.test(url) ? "Microsoft Teams" : "online class";

/** The academy's branded email layout. `body` is trusted HTML; escape any user text before passing it in. */
export function layout(title: string, subtitle: string, body: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #eaddd5;border-radius:12px;overflow:hidden;background:#fffdfb">
    <div style="background:#493637;color:#fff;padding:18px 22px"><b style="font-size:18px">${esc(title)}</b><br><span style="color:#eed5d5;font-size:13px">${esc(subtitle)}</span></div>
    <div style="padding:18px 22px;font-size:14px;line-height:1.55;color:#493637">${body}</div>
    <div style="padding:12px 22px;font-size:12px;color:#746967;border-top:1px solid #eaddd5">AEH Education Hub · Learn • Grow • Achieve · <a href="${SITE_URL}" style="color:#b87988">${SITE_URL.replace(/^https:\/\//, "")}</a></div></div>`;
}

export const button = (href: string, label: string) =>
  `<p style="margin:18px 0"><a href="${esc(href)}" style="background:#b87988;color:#fff;text-decoration:none;padding:11px 20px;border-radius:999px;display:inline-block;font-weight:bold">${esc(label)}</a></p>`;
