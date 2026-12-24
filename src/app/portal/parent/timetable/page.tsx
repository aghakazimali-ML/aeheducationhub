import type { Metadata } from "next";
import { ParentTimetable } from "@/components/portal/parent";

export const metadata: Metadata = { title: "Timetable" };

export default function Page() {
  return <ParentTimetable />;
}
