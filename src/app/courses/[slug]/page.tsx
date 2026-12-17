import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, CourseCard } from "@/components/cards";
import { Icon } from "@/components/icons";
import { getCategory, getCourse, getCourses } from "@/lib/courses";
import { teacherById } from "@/content/people";
import { SITE } from "@/content/site";

export function generateStaticParams() {
  return getCourses().map((c) => ({ slug: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const c = getCourse((await params).slug);
  if (!c) return { title: "Course not found" };
  return {
    title: c.name,
    description: `${c.name} (${c.board}) at AEH Education Hub. ${c.description}`,
    alternates: { canonical: `/courses/${c.id}` },
  };
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const c = getCourse((await params).slug);
  if (!c) notFound();
  const cat = getCategory(c.category)!;
  const t = teacherById(c.teacher);
  const more = getCourses().filter((x) => x.category === c.category && x.id !== c.id).slice(0, 3);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.name,
    description: c.description,
    courseCode: c.code,
    educationalLevel: c.level,
    provider: { "@type": "EducationalOrganization", name: SITE.name, sameAs: SITE.url },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", ...(t.id ? { instructor: { "@type": "Person", name: t.name } } : {}) },
  };

  return (
    <>
      <section className="course-hero">
        <div className="container">
          <Link className="back-link" href="/courses"><Icon name="back" /> Back to all courses</Link>
          <div className="panel">
            <div className="copy">
              <Link className="badge" href={cat.href} style={{ textDecoration: "none" }}>{cat.name}</Link>
              <h1>{c.subject}</h1>
              <p className="board">{c.board}</p>
              <div className="facts">
                <div><small>Duration</small><b>{c.duration}</b></div>
                <div><small>Level</small><b>{c.level}</b></div>
                <div><small>Subject Code</small><b>{c.code ?? "—"}</b></div>
              </div>
              <p className="motto script">Small steps every day lead to big results.</p>
            </div>
            <div className="art"><Image src="/images/course.jpg" alt="" width={1200} height={800} priority sizes="(max-width: 1024px) 100vw, 50vw" /></div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }}>
        <div className="container detail-grid">
          <div>
            <div className="card">
              <h2 className="card-title">About this subject</h2>
              <p>{c.description}</p>
              <div className="mini-grid">
                <div><small>Teacher</small><b>{t.name}</b></div>
                <div><small>Board</small><b>{c.board}</b></div>
                <div><small>Class</small><b>{c.level}</b></div>
                <div><small>Mode</small><b>Online · Google Meet</b></div>
              </div>
            </div>
            <div className="card">
              <h2 className="card-title">Course outline</h2>
              <ol className="syllabus">{c.outline.map((x) => <li key={x}>{x}</li>)}</ol>
            </div>
            {t.id ? (
              <div className="card teacher-card">
                <span className="eyebrow" style={{ marginBottom: 0 }}>Your Teacher</span>
                <div className="head">
                  <Avatar name={t.name} photo={t.photo} size="sm" />
                  <div><h3>{t.name}</h3><span className="chip">{t.subjects}</span></div>
                </div>
                <p className="qual"><b>Qualification:</b> {t.qualification}</p>
                <p className="bio">{t.bio}</p>
              </div>
            ) : (
              <div className="card"><h2 className="card-title">Your teacher</h2><p style={{ margin: 0 }}>A teacher will be assigned soon. <Link href="/teachers">Meet our teachers</Link>.</p></div>
            )}
          </div>
          <aside style={{ display: "grid", gap: 22 }} className="sticky">
            <div className="card">
              <h2 className="card-title">Course Fee</h2>
              <div className="fee">{c.fee}</div>
              <p className="muted" style={{ fontSize: ".86rem" }}>Register and our team will share the fee and class timings with you.</p>
              <ul className="check-list">{c.includes.map((x) => <li key={x}>{x}</li>)}</ul>
              <Link className="btn btn-primary btn-block" style={{ marginTop: 14 }} href={`/register?course=${c.id}`}>Register for this course</Link>
              <a className="btn btn-outline btn-block" style={{ marginTop: 10 }} href={`${SITE.social.whatsapp}?text=${encodeURIComponent(`Hello AEH, I'd like to know more about ${c.name}.`)}`} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
            </div>
            <div className="card">
              <h2 className="card-title">Course Information</h2>
              <ul className="info-list">
                <li><span>Teacher</span><span>{t.name}</span></li>
                <li><span>Duration</span><span>{c.duration}</span></li>
                <li><span>Level</span><span>{c.level}</span></li>
                {c.code && <li><span>Subject code</span><span>{c.code}</span></li>}
                <li><span>Live classes</span><span>Timetable shared after enrolment</span></li>
              </ul>
            </div>
          </aside>
        </div>
      </section>

      {more.length > 0 && (
        <section className="section alt">
          <div className="container">
            <div className="section-head"><div><h2>More in {cat.name}</h2></div><Link className="link-arrow" href={cat.href}>View all <Icon name="arrow" /></Link></div>
            <div className="grid grid-3">{more.map((x) => <CourseCard key={x.id} c={x} />)}</div>
          </div>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
