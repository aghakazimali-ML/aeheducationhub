import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FEATURES } from "@/content/site";
import { TeacherResources } from "@/components/portal/teacher";

export const metadata: Metadata = { title: "Lectures & Notes" };

// Part of the advanced LMS package: hidden until the feature is switched on in src/content/site.ts.
export default function Page() {
  if (!(FEATURES.resources)) notFound();
  return <TeacherResources />;
}
