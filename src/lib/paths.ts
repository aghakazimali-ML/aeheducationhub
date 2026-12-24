import type { Role } from "./types";

/** Login page per role. Admins sign in on the teacher page and land in the admin portal. */
export const LOGIN_PATH: Record<Role, string> = { student: "/student-login", teacher: "/teacher-login", admin: "/teacher-login", parent: "/parent-login" };
export const loginFor = (path: string) =>
  path.startsWith("/portal/student") ? LOGIN_PATH.student : path.startsWith("/portal/parent") ? LOGIN_PATH.parent : path.startsWith("/portal/admin") ? LOGIN_PATH.admin : LOGIN_PATH.teacher;
