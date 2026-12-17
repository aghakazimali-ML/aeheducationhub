import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DirectorCard, PageBanner, SectionHead } from "@/components/cards";
import { Icon } from "@/components/icons";
import { DIRECTORS } from "@/content/people";

export const metadata: Metadata = { title: "About", description: "AEH Education Hub is an online learning platform providing high-quality education and skill-building opportunities for students of all ages.", alternates: { canonical: "/about" } };

const WHY: [Parameters<typeof Icon>[0]["name"], string, string][] = [
  ["video", "Live & recorded lessons", "Live classes on Google Meet, with recordings so you can revisit difficult topics."],
  ["users", "Dedicated educators", "Experienced teachers who know the curriculum and care about every student."],
  ["clipboard", "Structured learning", "Syllabus-aligned lessons, past papers, mock tests and regular feedback."],
  ["heart", "Supportive community", "A warm, encouraging space where students feel confident to ask questions."],
  ["globe", "Learn from anywhere", "Online classes for students across Pakistan and abroad."],
  ["award", "Certificates", "Certificates are issued when a course or workshop is completed."],
];

export default function AboutPage() {
  return (
    <>
      <PageBanner title="About AEH" text="Learn • Grow • Achieve." />
      <section className="section alt">
        <div className="container split">
          <div className="media fade-in"><Image src="/images/about-pexels.jpg" alt="Books and a calm study corner" width={1000} height={1500} sizes="(max-width: 860px) 100vw, 50vw" priority /></div>
          <div>
            <span className="eyebrow">Our Story</span>
            <h2>About AEH Education Hub</h2>
            <p>AEH Education Hub is an online learning platform providing high-quality education and skill-building opportunities for students of all ages. We aim to make learning accessible, engaging and meaningful because every learner has the potential to achieve more.</p>
            <p>Our recorded lectures, live classes and supportive teachers help students from Grade 1 to A Levels and university entry tests learn at their own pace.</p>
            <Link className="btn btn-primary" href="/register">Join AEH <Icon name="arrow" /></Link>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container legal" style={{ margin: "0 auto" }}>
          <p>AEH Education Hub is an online learning platform dedicated to making quality education accessible, engaging and meaningful for every learner. We believe that education goes beyond textbooks and examinations; it is about building knowledge, developing skills, nurturing confidence and inspiring individuals to reach their full potential.</p>
          <p>We offer academic support for students from Grade 1 to A Levels, alongside skill-based courses, professional development workshops and technology-focused learning opportunities. Through structured lessons, dedicated educators and a student-centred approach, we aim to create an environment where every student is encouraged to explore, grow and achieve.</p>
          <p>At AEH, we are committed to shaping brighter futures by combining quality education with innovation, creativity and continuous learning.</p>
          <p style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", color: "var(--ink)", margin: 0 }}>
            AEH Education Hub<br /><span className="script">Learn • Grow • Achieve.</span>
          </p>
        </div>
      </section>
      <section className="section blush">
        <div className="container">
          <SectionHead title="Why Students Choose AEH" center />
          <div className="grid grid-3">
            {WHY.map(([ic, t, d]) => (
              <div className="card fade-in" key={t}>
                <ul className="feature-list"><li><span className="ic"><Icon name={ic} /></span><div><b>{t}</b><span>{d}</span></div></li></ul>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionHead title="Meet Our Directors" lead="The people guiding AEH Education Hub." link={["Our Teachers", "/teachers"]} />
          <div className="grid grid-3 trio">{DIRECTORS.map((d) => <DirectorCard key={d.name} d={d} />)}</div>
        </div>
      </section>
    </>
  );
}
