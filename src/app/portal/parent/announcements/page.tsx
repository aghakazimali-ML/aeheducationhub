import type { Metadata } from "next";
import { ParentAnnouncements } from "@/components/portal/parent";

export const metadata: Metadata = { title: "Announcements" };

export default function Page() {
  return <ParentAnnouncements />;
}
