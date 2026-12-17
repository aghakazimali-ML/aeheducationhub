import type { Metadata } from "next";
import { TeacherAnnouncements } from "@/components/portal/teacher";

export const metadata: Metadata = { title: "Announcements" };

export default function Page() {
  return <TeacherAnnouncements />;
}
