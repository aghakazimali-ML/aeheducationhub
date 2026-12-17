import type { Metadata } from "next";
import { PageBanner } from "@/components/cards";
import { SITE } from "@/content/site";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <>
      <PageBanner title="Privacy Policy" text="Last updated December 2026" />
      <section className="section">
        <div className="container legal">
          <h2>What we collect</h2>
          <p>Name, contact details, education level and course activity needed to run your learning.</p>
          <h2>How we use it</h2>
          <p>To manage enrolments, classes, payments and communications. We do not sell your data.</p>
          <h2>Your choices</h2>
          <p>Contact us to update or delete your information: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
        </div>
      </section>
    </>
  );
}
