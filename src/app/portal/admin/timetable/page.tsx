import type { Metadata } from "next";
import { AdminTimetable } from "@/components/portal/admin";

export const metadata: Metadata = { title: "Timetable" };

export default function Page() {
  return <AdminTimetable />;
}
