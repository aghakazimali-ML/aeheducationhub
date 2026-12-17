import type { Metadata } from "next";
import { PageBanner, TeacherCard } from "@/components/cards";
import { TEACHERS } from "@/content/people";
import { getCoursesByTeacher } from "@/lib/courses";

export const metadata: Metadata = { title: "Our Teachers", description: "Learn from experienced and dedicated educators at AEH Education Hub.", alternates: { canonical: "/teachers" } };

export default function TeachersPage() {
  return (
    <>
      <PageBanner title="Our Teachers" text="Learn from experienced and dedicated educators." />
      <section className="section">
        <div className="container"><div className="grid grid-3">{TEACHERS.map((t) => <TeacherCard key={t.id} t={t} courses={getCoursesByTeacher(t.id)} />)}</div></div>
      </section>
    </>
  );
}
