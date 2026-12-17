import type { Metadata } from "next";
import { StudentCourses } from "@/components/portal/student";

export const metadata: Metadata = { title: "My Courses" };

export default function Page() {
  return <StudentCourses />;
}
