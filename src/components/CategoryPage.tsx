import { Suspense } from "react";
import { PageBanner, SectionHead } from "./cards";
import { CourseBrowser } from "./CourseBrowser";
import { SubjectTable } from "./SubjectTable";
import { getCoursesIn, type CategoryId } from "@/lib/courses";

type Table = { id?: string; title: string; category: CategoryId; group?: string };

export function CategoryPage({ title, banner, lead, tables, categories }: { title: string; banner: string; lead: string; tables: Table[]; categories: CategoryId[] }) {
  return (
    <>
      <PageBanner title={title} text={banner} crumbs={[["Courses", "/courses"]]} />
      <section className="section alt">
        <div className="container">
          <p className="lead" style={{ marginBottom: 34 }}>{lead}</p>
          {tables.map((t) => (
            <div className="detail-block" key={t.title} id={t.id}>
              <h2>{t.title}</h2>
              <SubjectTable category={t.category} group={t.group} />
            </div>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionHead title={`Browse ${title} courses`} lead="Search and filter by class, subject or teacher." />
          <Suspense fallback={<p className="muted">Loading courses…</p>}>
            <CourseBrowser courses={getCoursesIn(...categories)} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
