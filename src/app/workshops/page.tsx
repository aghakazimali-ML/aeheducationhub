import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner, SectionHead, WorkshopCard } from "@/components/cards";
import { Icon } from "@/components/icons";
import { completedWorkshops, upcomingWorkshops, WORKSHOP_PERKS } from "@/content/workshops";

export const metadata: Metadata = { title: "Workshops", description: "Upcoming and completed AEH Education Hub workshops: practical learning with expert trainers and certificates.", alternates: { canonical: "/workshops" } };

const PERK_ICONS = ["spark", "users", "award"] as const;

export default function WorkshopsPage() {
  return (
    <>
      <PageBanner title="Workshops" text="Learn new skills. Gain real-world knowledge." />
      <section className="section">
        <div className="container">
          <ul className="perks">{WORKSHOP_PERKS.map((p, i) => <li key={p}><Icon name={PERK_ICONS[i]} /> {p}</li>)}</ul>
          <SectionHead title="Upcoming workshops" lead="Reserve your seat — places are limited." />
          <div className="grid grid-3">{upcomingWorkshops().map((w) => <WorkshopCard key={w.id} w={w} />)}</div>
        </div>
      </section>
      <section className="section blush">
        <div className="container">
          <SectionHead title="Completed workshops" lead="Watch the recordings and collect your certificate." />
          <div className="grid grid-2">{completedWorkshops().map((w) => <WorkshopCard key={w.id} w={w} />)}</div>
        </div>
      </section>
      <section className="section alt">
        <div className="container center">
          <h2>Want a workshop for your school or group?</h2>
          <p className="lead">We design custom workshops on study skills, technology and personal development.</p>
          <div className="btn-row" style={{ marginTop: 20 }}><Link className="btn btn-primary" href="/contact">Contact Us</Link></div>
        </div>
      </section>
    </>
  );
}
