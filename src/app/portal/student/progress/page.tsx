import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FEATURES } from "@/content/site";
import { StudentProgress } from "@/components/portal/student";

export const metadata: Metadata = { title: "My Progress" };

// Part of the advanced LMS package: hidden until the feature is switched on in src/content/site.ts.
export default function Page() {
  if (!(FEATURES.marks || FEATURES.attendance)) notFound();
  return <StudentProgress />;
}
