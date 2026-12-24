import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FEATURES } from "@/content/site";
import { ParentFees } from "@/components/portal/parent";

export const metadata: Metadata = { title: "Fees" };

// Part of the paid package: hidden until the feature is switched on in src/content/site.ts.
export default function Page() {
  if (!FEATURES.fees) notFound();
  return <ParentFees />;
}
