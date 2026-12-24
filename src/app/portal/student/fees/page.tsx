import type { Metadata } from "next";
import { StudentFees } from "@/components/portal/student";

export const metadata: Metadata = { title: "My Fees" };

export default function Page() {
  return <StudentFees />;
}
