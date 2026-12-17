import type { Metadata } from "next";
import { TeacherStudents } from "@/components/portal/teacher";

export const metadata: Metadata = { title: "Students" };

export default function Page() {
  return <TeacherStudents />;
}
