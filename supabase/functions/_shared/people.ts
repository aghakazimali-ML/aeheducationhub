import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

/** Emails of active students in the given courses (and their teachers, if asked), each address once. */
export async function studentEmails(db: SupabaseClient, courseIds: string[], withTeachers = false) {
  const { data: enr } = await db.from("enrollments").select("student_id").in("course_id", courseIds).eq("status", "active");
  const ids = new Set((enr ?? []).map((e) => e.student_id as string));
  if (withTeachers) {
    const { data: ct } = await db.from("course_teachers").select("teacher_id").in("course_id", courseIds);
    (ct ?? []).forEach((t) => ids.add(t.teacher_id as string));
  }
  if (!ids.size) return [];
  const { data: people } = await db.from("profiles").select("email").in("id", [...ids]);
  return [...new Set((people ?? []).map((p) => (p.email as string | null)?.toLowerCase()).filter((e): e is string => !!e))];
}
