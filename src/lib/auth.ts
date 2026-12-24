import "server-only";
import { supabaseServer } from "./supabase/server";
import type { Profile, Role } from "./types";

export const PORTAL_HOME: Record<Role, string> = { student: "/portal/student", teacher: "/portal/teacher", admin: "/portal/admin", parent: "/portal/parent" };

/** The signed-in user's profile, or null. */
export async function getProfile(): Promise<Profile | null> {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data ? { ...data, email: data.email ?? user.email ?? "" } : null;
}

export const isPendingTeacher = (p: Profile) => p.role === "student" && p.requested_role === "teacher";
