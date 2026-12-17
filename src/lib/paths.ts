import type { Role } from "./types";

/** Each role has its own login page and portal. */
export const LOGIN_PATH: Record<Role, string> = { student: "/student-login", teacher: "/teacher-login", admin: "/admin-login" };
export const loginFor = (path: string) =>
  path.startsWith("/portal/student") ? LOGIN_PATH.student : path.startsWith("/portal/admin") ? LOGIN_PATH.admin : LOGIN_PATH.teacher;
