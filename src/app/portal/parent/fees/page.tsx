import type { Metadata } from "next";
import { ParentFees } from "@/components/portal/parent";

export const metadata: Metadata = { title: "Fees" };

export default function Page() {
  return <ParentFees />;
}
