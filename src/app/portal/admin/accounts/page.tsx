import type { Metadata } from "next";
import { AdminAccounts } from "@/components/portal/admin";

export const metadata: Metadata = { title: "Create Account" };

export default function Page() {
  return <AdminAccounts />;
}
