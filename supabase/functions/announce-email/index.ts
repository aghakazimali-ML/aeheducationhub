// Emails announcements that were just posted. Admins and the course's teachers may call it.
//   { ids: number[], parents?: boolean, teachers?: boolean }
// Each announcement is emailed once, and only within 30 minutes of being posted.
// Students in the course get it; with parents (default on) so do their linked parents; with teachers (admins only) so do the course's teachers.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { button, esc, layout, mailProvider, sendToMany, SITE_URL } from "../_shared/mail.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const linkify = (s: string) => esc(s).replace(/https:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#b87988">${u}</a>`);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false },
  });
  const { data: u } = await caller.auth.getUser();
  if (!u.user) return json({ error: "Please sign in again." }, 401);
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: me } = await db.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
  if (me?.role !== "admin" && me?.role !== "teacher") return json({ error: "Only admins and teachers can email announcements." }, 403);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const ids = (Array.isArray(body.ids) ? body.ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 80);
  if (!ids.length) return json({ error: "No announcement to email." }, 400);
  const withParents = body.parents !== false;
  const withTeachers = me.role === "admin" && body.teachers === true;

  const since = new Date(Date.now() - 30 * 60_000).toISOString();
  const { data: rows } = await db.from("announcements").select("id, course_id, title, body").in("id", ids).is("emailed_at", null).gte("created_at", since);
  let list = rows ?? [];
  if (me.role === "teacher") {
    const { data: mine } = await db.from("course_teachers").select("course_id").eq("teacher_id", u.user.id);
    const allowed = new Set((mine ?? []).map((m) => m.course_id as string));
    list = list.filter((a) => allowed.has(a.course_id as string));
  }
  if (!list.length) return json({ error: "These announcements were already emailed, or are too old to email." }, 400);

  // Claim them first so a second call cannot email them again.
  const { data: claimed } = await db.from("announcements").update({ emailed_at: new Date().toISOString() }).in("id", list.map((a) => a.id)).is("emailed_at", null).select("id");
  const claimedIds = new Set((claimed ?? []).map((c) => c.id));
  list = list.filter((a) => claimedIds.has(a.id));
  if (!list.length) return json({ error: "Already emailed." }, 400);

  const courseIds = [...new Set(list.map((a) => a.course_id as string))];
  const [{ data: enr }, { data: ct }] = await Promise.all([
    db.from("enrollments").select("student_id, course_id").in("course_id", courseIds).eq("status", "active"),
    withTeachers ? db.from("course_teachers").select("teacher_id, course_id").in("course_id", courseIds) : Promise.resolve({ data: [] as { teacher_id: string; course_id: string }[] }),
  ]);
  const studentIds = [...new Set((enr ?? []).map((e) => e.student_id as string))];
  const { data: links } = withParents && studentIds.length
    ? await db.from("parent_links").select("parent_id, student_id").in("student_id", studentIds)
    : { data: [] as { parent_id: string; student_id: string }[] };
  const everyone = [...new Set([...studentIds, ...(links ?? []).map((l) => l.parent_id), ...(ct ?? []).map((t) => t.teacher_id)])];
  const { data: people } = everyone.length ? await db.from("profiles").select("id, email, role").in("id", everyone) : { data: [] };
  const person = new Map((people ?? []).map((p) => [p.id as string, p as { id: string; email: string | null; role: string }]));

  const portal = (role?: string) => `${SITE_URL}/portal/${role === "parent" ? "parent" : role === "teacher" ? "teacher" : "student"}/announcements`;
  let emailed = 0;
  const errors: string[] = [];
  for (const a of list) {
    const cid = a.course_id as string;
    const kids = (enr ?? []).filter((e) => e.course_id === cid).map((e) => e.student_id as string);
    const byRole: Record<string, string[]> = { student: [], parent: [], teacher: [] };
    kids.forEach((id) => { const p = person.get(id); if (p?.email) byRole.student.push(p.email); });
    (links ?? []).filter((l) => kids.includes(l.student_id)).forEach((l) => { const p = person.get(l.parent_id); if (p?.email) byRole.parent.push(p.email); });
    (ct ?? []).filter((t) => t.course_id === cid).forEach((t) => { const p = person.get(t.teacher_id); if (p?.email) byRole.teacher.push(p.email); });
    const log = { kind: "announcement", course_ids: [cid], title: String(a.title).slice(0, 200), sent_by: u.user.id };
    const total = byRole.student.length + byRole.parent.length + byRole.teacher.length;
    if (!total) { await db.from("notification_log").insert({ ...log, status: "no_recipients" }); continue; }
    if (!mailProvider) { await db.from("notification_log").insert({ ...log, status: "not_configured" }); continue; }
    try {
      let n = 0;
      for (const role of ["student", "parent", "teacher"]) {
        if (!byRole[role].length) continue;
        const intro = role === "parent" ? `<p style="color:#746967;font-size:13px">An update from your child's class.</p>` : "";
        const html = layout(String(a.title), "New announcement · AEH Education Hub",
          `${intro}<p style="white-space:pre-wrap">${linkify(String(a.body))}</p>${button(portal(role), "Open the portal")}`);
        n += await sendToMany(byRole[role], { subject: `${a.title} · AEH Education Hub`, html });
      }
      emailed += n;
      await db.from("notification_log").insert({ ...log, status: "sent", recipients: n });
    } catch (e) {
      errors.push((e as Error).message);
      await db.from("notification_log").insert({ ...log, status: "failed", error: (e as Error).message.slice(0, 500) });
    }
  }
  if (errors.length) return json({ error: "Posted, but some emails failed: " + errors[0], emailed }, 400);
  if (!mailProvider) return json({ ok: true, emailed: 0, note: "Posted. Emails were not sent because email isn't set up yet." });
  return json({ ok: true, emailed });
});
