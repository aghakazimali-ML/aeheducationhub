import type { Metadata } from "next";
import { AdminAnnouncements } from "@/components/portal/admin";

export const metadata: Metadata = { title: "Announcements" };

export default function Page() {
  return <AdminAnnouncements />;
}
