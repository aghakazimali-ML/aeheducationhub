import type { Metadata } from "next";
import { AdminAttendance } from "@/components/portal/admin";

export const metadata: Metadata = { title: "Attendance" };

export default function Page() {
  return <AdminAttendance />;
}
