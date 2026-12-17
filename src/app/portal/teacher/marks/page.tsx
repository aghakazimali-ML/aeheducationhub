import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FEATURES } from "@/content/site";
import { TeacherMarks } from "@/components/portal/teacher";

export const metadata: Metadata = { title: "Tests & Marks" };

// Part of the advanced LMS package: hidden until the feature is switched on in src/content/site.ts.
export default function Page() {
  if (!(FEATURES.marks)) notFound();
  return <TeacherMarks />;
}
