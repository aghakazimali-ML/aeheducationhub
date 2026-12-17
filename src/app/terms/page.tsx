import type { Metadata } from "next";
import { PageBanner } from "@/components/cards";
import { SITE } from "@/content/site";

export const metadata: Metadata = { title: "Terms & Conditions", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <>
      <PageBanner title="Terms & Conditions" text="Last updated December 2026" />
      <section className="section">
        <div className="container legal">
          <h2>Enrolment</h2>
          <p>Access to paid courses is granted after registration approval and payment verification.</p>
          <h2>Fees</h2>
          <p>Fees are set by AEH and shown on each course page. Fees are non-transferable.</p>
          <h2>Conduct</h2>
          <p>Students must respect teachers and peers, and not share course materials or class links.</p>
          <h2>Contact</h2>
          <p>Questions about these terms? Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call {SITE.phone}.</p>
        </div>
      </section>
    </>
  );
}
