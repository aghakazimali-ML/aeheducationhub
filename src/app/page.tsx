import Image from "next/image";
import Link from "next/link";
import { CategoryCard, DirectorCard, QuoteCard, SectionHead, TeacherCard, WorkshopCard } from "@/components/cards";
import { ContactInfo } from "@/components/ContactInfo";
import { ContactForm } from "@/components/forms";
import { Icon } from "@/components/icons";
import { CATEGORIES, getCourses } from "@/lib/courses";
import { DIRECTORS, TEACHERS, TESTIMONIALS } from "@/content/people";
import { upcomingWorkshops, WORKSHOP_PERKS } from "@/content/workshops";

const PERK_ICONS = ["spark", "users", "award"] as const;

export default function Home() {
  const courseCount = getCourses().length;
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="welcome">Welcome to</span>
            <h1>AEH Education Hub</h1>
            <p className="tagline">Learn • Grow • Achieve.</p>
            <p className="lead">Quality education, expert guidance and a supportive community — all in one place.</p>
            <div className="btn-row" style={{ marginTop: 26 }}>
              <Link className="btn btn-primary btn-lg" href="/courses">Explore Our Courses <Icon name="arrow" /></Link>
              <Link className="btn btn-outline btn-lg" href="/register">Register Now</Link>
            </div>
            <div className="hero-badges">
              <span><Icon name="video" /> Live online classes</span>
              <span><Icon name="cap" /> Grade 1 to A Levels</span>
              <span><Icon name="award" /> Experienced teachers</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="frame"><Image src="/images/hero.png" alt="" fill priority sizes="(max-width: 860px) 100vw, 55vw" /></div>
            <div className="float-card one"><span className="dot"><Icon name="book" /></span><div><b>{courseCount}+</b>subjects</div></div>
            <div className="float-card two"><span className="dot"><Icon name="video" /></span><div><b>Live</b>online classes</div></div>
          </div>
        </div>
      </section>

      <section className="stats-strip" aria-label="AEH at a glance">
        <div className="container">
          <div className="stat"><strong>{courseCount}+</strong><span>Subjects offered</span></div>
          <div className="stat"><strong>{CATEGORIES.length}</strong><span>Programmes, Grade 1 to A Levels</span></div>
          <div className="stat"><strong>{TEACHERS.length}</strong><span>Dedicated teachers</span></div>
          <div className="stat"><strong>25+</strong><span>Years of teaching experience</span></div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead title="Our Courses" lead="Build your skills. Create your future." link={["View All Courses", "/courses"]} />
          <div className="grid grid-6">{CATEGORIES.filter((c) => c.id !== "skills").map((c) => <CategoryCard key={c.id} c={c} />)}</div>
        </div>
      </section>

      <section className="section blush">
        <div className="container split">
          <div>
            <SectionHead title="Upcoming Workshops" lead="Learn new skills. Gain real-world knowledge." />
            <ul className="perks">{WORKSHOP_PERKS.map((p, i) => <li key={p}><Icon name={PERK_ICONS[i]} /> {p}</li>)}</ul>
            <div className="grid" style={{ gap: 16 }}>{upcomingWorkshops().slice(0, 2).map((w) => <WorkshopCard key={w.id} w={w} />)}</div>
            <p style={{ marginTop: 22 }}><Link className="link-arrow" href="/workshops">View All Workshops <Icon name="arrow" /></Link></p>
          </div>
          <div className="media fade-in"><Image src="/images/workshops.png" alt="Students learning together at an AEH workshop" width={800} height={800} sizes="(max-width: 860px) 100vw, 50vw" /></div>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div className="media fade-in"><Image src="/images/about.png" alt="Learning at AEH Education Hub" width={736} height={736} sizes="(max-width: 860px) 100vw, 50vw" /></div>
          <div>
            <span className="eyebrow">About AEH</span>
            <h2>Every learner has the potential to achieve more</h2>
            <p>AEH Education Hub is an online learning platform providing high-quality education and skill-building opportunities for students of all ages. We aim to make learning accessible, engaging and meaningful because every learner has the potential to achieve more.</p>
            <div className="values"><div><b>Learn</b><small>Clear concepts</small></div><div><b>Grow</b><small>Real confidence</small></div><div><b>Achieve</b><small>Top results</small></div></div>
            <Link className="btn btn-primary" href="/about">Our Story <Icon name="arrow" /></Link>
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <SectionHead title="Meet Our Directors" lead="The people guiding AEH Education Hub." link={["Our Directors", "/directors"]} />
          <div className="grid grid-3 trio">{DIRECTORS.map((d) => <DirectorCard key={d.name} d={d} />)}</div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead title="Our Teachers" lead="Learn from experienced and dedicated educators." link={["Meet Our Teachers", "/teachers"]} />
          <div className="grid grid-3">{TEACHERS.slice(0, 3).map((t) => <TeacherCard key={t.id} t={t} />)}</div>
        </div>
      </section>

      <section className="section blush" id="testimonials">
        <div className="container">
          <SectionHead title="What Our Students Say" lead="Real stories. Lasting impact." link={["All Testimonials", "/testimonials"]} />
          <div className="grid grid-3">{TESTIMONIALS.map((t) => <QuoteCard key={t.name} t={t} />)}</div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead title="How to Join AEH" lead="Start learning in four simple steps." center />
          <div className="steps">
            {[
              ["Choose a course", "Browse subjects by level, subject or teacher."],
              ["Register online", "Fill in the short registration form."],
              ["Get approved", "We confirm your seat and create your student account."],
              ["Start learning", "Log in to see your timetable and join live classes."],
            ].map(([t, d]) => <div className="card step fade-in" key={t}><h3>{t}</h3><p>{d}</p></div>)}
          </div>
        </div>
      </section>

      <section className="section alt" id="contact">
        <div className="container">
          <SectionHead title="Get in Touch" lead="Have questions? We're here to help!" />
          <div className="contact-grid">
            <ContactInfo />
            <ContactForm />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0, background: "var(--paper)" }}>
        <div className="container">
          <div className="cta-band fade-in">
            <h2>Ready to learn, grow and achieve?</h2>
            <p>Join AEH Education Hub today and learn with teachers who care about your progress.</p>
            <div className="btn-row" style={{ justifyContent: "center" }}>
              <Link className="btn btn-white btn-lg" href="/register">Register Now</Link>
              <Link className="btn btn-lg" style={{ color: "#fff", borderColor: "rgba(255,255,255,.6)" }} href="/courses">Browse Courses</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
