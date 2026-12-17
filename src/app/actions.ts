"use server";

import { CATEGORIES, getCourse } from "@/lib/courses";
import { supabaseServer } from "@/lib/supabase/server";
import { SITE } from "@/content/site";
import { WORKSHOPS } from "@/content/workshops";

export type FormState = { ok: boolean; message: string } | null;

const text = (f: FormData, key: string, max = 500) => {
  const v = String(f.get(key) ?? "").trim().slice(0, max);
  return v || null;
};
const levelName = (id: string | null) =>
  id === "workshop" ? "Workshop" : (CATEGORIES.find((c) => c.id === id)?.name ?? null);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FAIL = `Sorry, we couldn't send your form. Please try again, or email us at ${SITE.email}.`;

export async function submitRegistration(_: FormState, f: FormData): Promise<FormState> {
  const thanks = { ok: true, message: "Thank you for registering! Our team will contact you within 24 hours to confirm your seat. Once approved, an admin will create your student account." };
  if (text(f, "website")) return thanks; // a spam bot filled the hidden field
  const row = {
    student_name: text(f, "name", 120), parent_name: text(f, "parent", 120), email: text(f, "email", 200),
    phone: text(f, "phone", 40), class_level: levelName(text(f, "level", 40)), city: text(f, "city", 120),
    course_id: text(f, "course", 120), preferred_time: text(f, "time", 40), source: text(f, "source", 60), notes: text(f, "notes", 2000),
  };
  if (!row.student_name || !row.email || !row.phone || !row.class_level || !row.course_id) return { ok: false, message: "Please fill in all required fields." };
  if (!EMAIL.test(row.email)) return { ok: false, message: "Please enter a valid email address." };
  if (row.phone.replace(/\D/g, "").length < 5) return { ok: false, message: "Please enter a valid phone number." };
  const workshop = WORKSHOPS.find((w) => w.id === row.course_id && !w.completed);
  const item = getCourse(row.course_id)?.name ?? workshop?.title;
  if (!item) return { ok: false, message: "Please choose a course or workshop from the list." };

  const sb = await supabaseServer();
  if (workshop?.seats) {
    const { data } = await sb.rpc("workshop_seats_taken", { ids: [workshop.id] });
    const taken = (data as { id: string; taken: number }[] | null)?.[0]?.taken ?? 0;
    if (taken >= workshop.seats) return { ok: false, message: "Sorry, this workshop is full. Message us on WhatsApp to join the waiting list." };
  }
  const { error } = await sb.from("registrations").insert({ ...row, course_name: item });
  if (error) { console.error("registration insert failed", error); return { ok: false, message: FAIL }; }
  return workshop ? { ok: true, message: `Thank you! Your seat request for “${workshop.title}” is received. We will confirm it on WhatsApp or email.` } : thanks;
}

export async function submitContact(_: FormState, f: FormData): Promise<FormState> {
  const thanks = { ok: true, message: "Thank you for your message! We will get back to you shortly." };
  if (text(f, "website")) return thanks;
  const row = { name: text(f, "name", 120), email: text(f, "email", 200), phone: text(f, "phone", 40), subject: text(f, "subject", 120), message: text(f, "message", 5000) };
  if (!row.name || !row.email || !row.message) return { ok: false, message: "Please fill in your name, email and message." };
  if (!EMAIL.test(row.email)) return { ok: false, message: "Please enter a valid email address." };

  const sb = await supabaseServer();
  const { error } = await sb.from("contact_messages").insert(row);
  if (error) { console.error("contact insert failed", error); return { ok: false, message: FAIL }; }
  return thanks;
}
