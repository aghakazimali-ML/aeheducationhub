import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fmtDay, fmtTime } from "@/components/cards";
import { WorkshopForm } from "@/components/forms";
import { Icon } from "@/components/icons";
import { SeatsLeft } from "@/components/SeatsLeft";
import { getWorkshop, WORKSHOP_PERKS, WORKSHOPS } from "@/content/workshops";
import { SITE } from "@/content/site";

export function generateStaticParams() {
  return WORKSHOPS.map((w) => ({ id: w.id }));
}

export async function generateMetadata({ params }: PageProps<"/workshops/[id]">): Promise<Metadata> {
  const w = getWorkshop((await params).id);
  return w ? { title: w.title, description: w.text, alternates: { canonical: `/workshops/${w.id}` } } : { title: "Workshop not found" };
}

const PERK_ICONS = ["spark", "users", "award"] as const;

export default async function WorkshopPage({ params }: PageProps<"/workshops/[id]">) {
  const w = getWorkshop((await params).id);
  if (!w) notFound();
  const d = fmtDay(w.date);
  const jsonLd = w.completed ? null : {
    "@context": "https://schema.org", "@type": "Event", name: w.title, description: w.text,
    startDate: `${w.date}T${w.time ?? "00:00"}:00+05:00`, eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: `${SITE.url}/workshops/${w.id}` },
    organizer: { "@type": "EducationalOrganization", name: SITE.name, url: SITE.url },
    ...(w.host ? { performer: { "@type": "Person", name: w.host } } : {}),
  };
  return (
    <>
      <section className="course-hero">
        <div className="container">
          <Link className="back-link" href="/workshops"><Icon name="back" /> Back to all workshops</Link>
          <div className="panel">
            <div className="copy">
              <span className="badge">{w.completed ? "Completed workshop" : "Upcoming workshop"}</span>
              <h1>{w.title}</h1>
              <p className="board">{w.completed ? `Completed ${d.short}` : `${d.full}${w.time ? ` · ${fmtTime(w.time)} (PKT)` : ""}`}{w.host && ` · with ${w.host}`}</p>
              <p>{w.text}</p>
              <ul className="perks" style={{ margin: 0 }}>{WORKSHOP_PERKS.map((p, i) => <li key={p}><Icon name={PERK_ICONS[i]} /> {p}</li>)}</ul>
            </div>
            <div className="art"><Image src="/images/workshops.png" alt="" width={800} height={800} priority sizes="(max-width: 1024px) 100vw, 50vw" /></div>
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 10 }}>
        <div className="container detail-grid">
          <div className="card">
            <h2 className="card-title">{w.completed ? "Recording & certificate" : "About this workshop"}</h2>
            {w.completed ? (
              <>
                <p>{w.fee} · Completed {d.short}</p>
                <ul className="check-list"><li>Full recording of the workshop</li><li>Certificate for attendees</li></ul>
                <Link className="btn btn-primary" href="/student-login">Log in to watch</Link>
              </>
            ) : (
              <>
                <ul className="info-list">
                  <li><span>Date</span><span>{d.full}</span></li>
                  {w.time && <li><span>Time</span><span>{fmtTime(w.time)} (Pakistan time)</span></li>}
                  {w.host && <li><span>Trainer</span><span>{w.host}</span></li>}
                  <li><span>Fee</span><span>{w.fee}</span></li>
                  <li><span>Where</span><span>Online · link shared after registration</span></li>
                </ul>
                <p className="muted" style={{ marginTop: 16, marginBottom: 0 }}>Certificates are issued to everyone who attends.</p>
              </>
            )}
          </div>
          {!w.completed && (
            <aside className="card sticky">
              <h2 className="card-title">Register</h2>
              <p className="muted" style={{ fontSize: ".88rem" }}>{w.fee}{w.seats ? <> · <SeatsLeft id={w.id} seats={w.seats} /></> : null}</p>
              <WorkshopForm id={w.id} />
            </aside>
          )}
        </div>
      </section>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
    </>
  );
}
