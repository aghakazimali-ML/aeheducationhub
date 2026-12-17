import type { Metadata } from "next";
import { TeacherTimetable } from "@/components/portal/teacher";

export const metadata: Metadata = { title: "My Timetable" };

export default function Page() {
  return <TeacherTimetable />;
}
