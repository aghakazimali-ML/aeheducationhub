import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FEATURES } from "@/content/site";
import { StudentFees } from "@/components/portal/student";

export const metadata: Metadata = { title: "My Fees" };

// Part of the paid package: hidden until the feature is switched on in src/content/site.ts.
export default function Page() {
  if (!FEATURES.fees) notFound();
  return <StudentFees />;
}
