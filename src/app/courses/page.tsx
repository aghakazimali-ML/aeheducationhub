import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageBanner } from "@/components/cards";
import { CourseBrowser } from "@/components/CourseBrowser";
import { CATEGORIES, getCourses } from "@/lib/courses";

export const metadata: Metadata = {
  title: "Courses",
  description: "Search every AEH Education Hub course: A Levels, O Levels, Matric, FSC, ECAT & MDCAT preparation, Grade 1–8 and skills courses. Filter by class, subject and teacher.",
  alternates: { canonical: "/courses" },
};

export default function CoursesPage() {
  return (
    <>
      <PageBanner title="Our Courses" text="Build your skills. Create your future. Search, filter and explore every subject we teach." />
      <section className="section">
        <div className="container">
          <div className="tabs">{CATEGORIES.map((c) => <Link key={c.id} className="tab" href={c.href}>{c.name}</Link>)}</div>
          <Suspense fallback={<p className="muted">Loading courses…</p>}>
            <CourseBrowser courses={getCourses()} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
