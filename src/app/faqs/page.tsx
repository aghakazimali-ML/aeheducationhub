import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner } from "@/components/cards";
import { FAQS } from "@/content/site";

export const metadata: Metadata = { title: "FAQs", description: "Quick answers to common questions about enrolling, classes, fees and certificates at AEH Education Hub.", alternates: { canonical: "/faqs" } };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

export default function FaqsPage() {
  return (
    <>
      <PageBanner title="FAQs" text="Quick answers to common questions." />
      <section className="section">
        <div className="container">
          <div className="faq">
            {FAQS.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
          <p className="center muted" style={{ marginTop: 34 }}>Still have a question? <Link href="/contact">Contact us</Link> — we&apos;re here to help.</p>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
