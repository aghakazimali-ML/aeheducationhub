import type { Metadata } from "next";
import { AdminDashboard } from "@/components/portal/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <AdminDashboard />;
}
