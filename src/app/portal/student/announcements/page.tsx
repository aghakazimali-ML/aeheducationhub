import type { Metadata } from "next";
import { StudentAnnouncements } from "@/components/portal/student";

export const metadata: Metadata = { title: "Announcements" };

export default function Page() {
  return <StudentAnnouncements />;
}
