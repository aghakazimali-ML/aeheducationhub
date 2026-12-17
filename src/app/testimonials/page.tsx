import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner, QuoteCard } from "@/components/cards";
import { TESTIMONIALS } from "@/content/people";

export const metadata: Metadata = { title: "Testimonials", description: "What students and parents say about AEH Education Hub.", alternates: { canonical: "/testimonials" } };

export default function TestimonialsPage() {
  return (
    <>
      <PageBanner title="What Our Students Say" text="Real stories. Lasting impact." />
      <section className="section">
        <div className="container">
          <div className="grid grid-3">{TESTIMONIALS.map((t) => <QuoteCard key={t.name} t={t} />)}</div>
          <div className="cta-band" style={{ marginTop: 56 }}>
            <h2>Write the next success story</h2>
            <p>Join AEH Education Hub and learn with teachers who care about your progress.</p>
            <Link className="btn btn-white btn-lg" href="/register">Register Now</Link>
          </div>
        </div>
      </section>
    </>
  );
}
