import type { Metadata } from "next";
import { ParentAttendance } from "@/components/portal/parent";

export const metadata: Metadata = { title: "Attendance" };

export default function Page() {
  return <ParentAttendance />;
}
