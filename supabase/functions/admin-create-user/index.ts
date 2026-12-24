// Creates a student, teacher or parent account. Only signed-in admins may call it.
// A parent account is linked to the students given in student_ids.
// The service-role key is read from the function's environment and never leaves Supabase.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function tempPassword() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return "Aeh-" + Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authHeader = req.headers.get("Authorization") ?? "";

  // Act as the caller for everything except creating the auth user, so row-level security still applies.
  const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
  const { data: u } = await caller.auth.getUser();
  if (!u.user) return json({ error: "Please sign in again." }, 401);
  const { data: me } = await caller.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
  if (me?.role !== "admin") return json({ error: "Only admins can create accounts." }, 403);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const email = String(body.email ?? "").trim().toLowerCase();
  const fullName = String(body.full_name ?? "").trim().slice(0, 120);
  const phone = String(body.phone ?? "").trim().slice(0, 40) || null;
  const role = body.role === "teacher" ? "teacher" : body.role === "parent" ? "parent" : "student";
  const studentIds = (Array.isArray(body.student_ids) ? body.student_ids : []).map(String).filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 10);
  if (role === "parent" && !studentIds.length) return json({ error: "Choose the parent's child (the student account)." }, 400);
  const courseId = body.course_id ? String(body.course_id).slice(0, 120) : null;
  const registrationId = body.registration_id ? Number(body.registration_id) : null;
  let password = String(body.password ?? "");
  if (!EMAIL.test(email)) return json({ error: "Please enter a valid email address." }, 400);
  if (!fullName) return json({ error: "Please enter the person's full name." }, 400);
  if (password && password.length < 8) return json({ error: "The password must be at least 8 characters." }, 400);
  if (!password) password = tempPassword();

  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data: created, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: fullName, phone },
  });
  if (error || !created.user) {
    const msg = /already|exists|registered/i.test(error?.message ?? "") ? "An account with this email already exists." : (error?.message ?? "Could not create the account.");
    return json({ error: msg }, 400);
  }
  const id = created.user.id;

  const warnings: string[] = [];
  if (role !== "student") {
    const { error: e } = await caller.rpc("set_user_role", { target: id, new_role: role });
    if (e) warnings.push(`The account was created, but the ${role} role could not be set: ` + e.message);
  }
  if (role === "parent") {
    const { error: e } = await caller.from("parent_links").insert(studentIds.map((student_id) => ({ parent_id: id, student_id })));
    if (e) warnings.push("The account was created, but it could not be linked to the student: " + e.message);
  }
  if (courseId && role !== "parent") {
    const { error: e } = role === "teacher"
      ? await caller.from("course_teachers").insert({ course_id: courseId, teacher_id: id })
      : await caller.from("enrollments").insert({ course_id: courseId, student_id: id });
    if (e) warnings.push("The account was created, but the course could not be added: " + e.message);
  }
  if (registrationId) {
    await caller.from("registrations").update({ status: "enrolled" }).eq("id", registrationId);
  }
  return json({ id, email, password, generated: !body.password, warnings });
});
