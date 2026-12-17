import type { Metadata } from "next";
import { StudentTimetable } from "@/components/portal/student";

export const metadata: Metadata = { title: "My Timetable" };

export default function Page() {
  return <StudentTimetable />;
}
