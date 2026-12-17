import type { Metadata } from "next";
import { AdminRegistrations } from "@/components/portal/admin";

export const metadata: Metadata = { title: "Registrations" };

export default function Page() {
  return <AdminRegistrations />;
}
