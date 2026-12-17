import Image from "next/image";
import Link from "next/link";
import type { Category, Course } from "@/lib/courses";
import { getCategory, getCoursesIn, teacherName } from "@/lib/courses";
import { initials, type Director, type Teacher, type Testimonial } from "@/content/people";
import type { Workshop } from "@/content/workshops";
import { Icon } from "./icons";

export function SectionHead({ title, lead, eyebrow, link, center }: { title: string; lead?: string; eyebrow?: string; link?: [string, string]; center?: boolean }) {
  return (
    <div className={`section-head${center ? " center" : ""}`}>
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {lead && <p>{lead}</p>}
      </div>
      {link && <Link className="link-arrow" href={link[1]}>{link[0]} <Icon name="arrow" /></Link>}
    </div>
  );
}

export function PageBanner({ title, text, crumbs = [] }: { title: string; text?: string; crumbs?: [string, string?][] }) {
  return (
    <section className="page-banner">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          {crumbs.map(([label, href]) => (
            <span key={label}> / {href ? <Link href={href}>{label}</Link> : label}</span>
          ))}
          <span> / {title}</span>
        </nav>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
    </section>
  );
}

export function Avatar({ name, photo, size }: { name: string; photo?: string; size?: "sm" }) {
  return (
    <div className={`avatar${size ? ` ${size}` : ""}`}>
      {photo ? <Image src={photo} alt={name} width={size ? 64 : 104} height={size ? 64 : 104} /> : <span aria-hidden="true">{initials(name)}</span>}
    </div>
  );
}

export function CategoryCard({ c }: { c: Category }) {
  const n = getCoursesIn(c.id).length;
  return (
    <Link className="card cat-card fade-in" href={c.href}>
      <span className="ic"><Icon name={c.icon} /></span>
      <h3>{c.name}</h3>
      <p>{c.short}</p>
      <span className="count">{n} subjects</span>
    </Link>
  );
}

export function CourseCard({ c }: { c: Course }) {
  return (
    <article className="card hover course-card fade-in">
      <div className="top">
        <div className="row">
          <span className="badge">{getCategory(c.category)?.name}</span>
          {c.code && <span className="code">{c.code}</span>}
        </div>
        <h3><Link href={`/courses/${c.id}`} style={{ color: "inherit", textDecoration: "none" }}>{c.subject}</Link></h3>
        <div className="board">{c.board}</div>
        <ul className="meta">
          <li><Icon name="user" /> {teacherName(c)}</li>
          <li><Icon name="clock" /> {c.duration} · {c.level}</li>
          <li><Icon name="tag" /> {c.fee}</li>
        </ul>
      </div>
      <div className="card-actions">
        <Link className="btn btn-outline btn-sm" href={`/courses/${c.id}`}>View Details</Link>
        <Link className="btn btn-primary btn-sm" href={`/register?course=${c.id}`}>Register</Link>
      </div>
    </article>
  );
}

export const fmtDay = (iso: string) => {
  const d = new Date(iso + "T00:00:00Z");
  return {
    day: d.getUTCDate(),
    mon: d.toLocaleString("en", { month: "short", timeZone: "UTC" }),
    short: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
    full: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
  };
};

export const fmtTime = (t?: string) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export function WorkshopCard({ w }: { w: Workshop }) {
  const d = fmtDay(w.date);
  return (
    <article className="card hover workshop-card fade-in">
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
        <div className="date-box"><strong>{d.day}</strong><span>{d.mon}</span></div>
        <div>
          <span className="when"><Icon name="calendar" /> {d.short}{w.time && ` · ${fmtTime(w.time)}`}</span>
          <h3>{w.title}</h3>
          {w.host && <div className="host">with {w.host}</div>}
        </div>
      </div>
      <p>{w.text}</p>
      <div className="foot">
        <span>
          <span className={`badge ${w.completed ? "grey" : w.fee === "Free" ? "green" : "gold"}`} style={{ margin: 0 }}>{w.fee}</span>{" "}
          <small>{w.completed ? w.extras : w.seats ? `${w.seats} seats` : ""}</small>
        </span>
        <Link className={`btn btn-sm ${w.completed ? "btn-outline" : "btn-primary"}`} href={`/workshops/${w.id}`}>{w.completed ? "View Details" : "Reserve a Seat"}</Link>
      </div>
    </article>
  );
}

export function DirectorCard({ d }: { d: Director }) {
  return (
    <article className="card hover person fade-in">
      <Avatar name={d.name} photo={d.photo} />
      <h3>{d.name}</h3>
      <div className="role">{d.role}</div>
      <div className="qual">{d.qualification}</div>
    </article>
  );
}

export function TeacherCard({ t, courses }: { t: Teacher; courses?: Course[] }) {
  return (
    <article className="card hover teacher-card fade-in">
      <div className="head">
        <Avatar name={t.name} photo={t.photo} size="sm" />
        <div>
          <h3>{t.name}</h3>
          <span className="chip">{t.subjects}</span>
        </div>
      </div>
      <p className="qual"><b>Qualification:</b> {t.qualification}</p>
      <p className="bio">{t.bio}</p>
      {courses && courses.length > 0 && (
        <div className="courses">
          Teaches: {courses.map((c, i) => <span key={c.id}>{i > 0 && ", "}<Link href={`/courses/${c.id}`}>{c.name}</Link></span>)}
        </div>
      )}
    </article>
  );
}

export function QuoteCard({ t }: { t: Testimonial }) {
  return (
    <article className="card hover quote fade-in">
      <span className="mark" aria-hidden="true">“</span>
      <div className="stars" aria-label="5 out of 5">★★★★★</div>
      <p>{t.text}</p>
      <div className="who"><Avatar name={t.name} /> <div>{t.name}<small>{t.course}</small></div></div>
    </article>
  );
}
