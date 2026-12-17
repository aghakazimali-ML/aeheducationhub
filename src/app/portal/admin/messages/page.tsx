import type { Metadata } from "next";
import { AdminMessages } from "@/components/portal/admin";

export const metadata: Metadata = { title: "Messages" };

export default function Page() {
  return <AdminMessages />;
}
