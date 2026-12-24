import type { Metadata } from "next";
import { AdminFees } from "@/components/portal/fees";

export const metadata: Metadata = { title: "Fees" };

export default function Page() {
  return <AdminFees />;
}
