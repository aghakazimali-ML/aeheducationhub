import type { Metadata } from "next";
import { AdminTeachers } from "@/components/portal/admin";

export const metadata: Metadata = { title: "Teacher Assignments" };

export default function Page() {
  return <AdminTeachers />;
}
