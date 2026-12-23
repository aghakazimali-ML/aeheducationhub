import type { Metadata } from "next";
import { AdminUsers } from "@/components/portal/admin";

export const metadata: Metadata = { title: "Users & Approvals" };

export default function Page() {
  return <AdminUsers />;
}
