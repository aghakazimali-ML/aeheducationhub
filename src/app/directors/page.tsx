import type { Metadata } from "next";
import { DirectorCard, PageBanner } from "@/components/cards";
import { DIRECTORS } from "@/content/people";

export const metadata: Metadata = { title: "Our Directors", description: "Meet the directors guiding AEH Education Hub.", alternates: { canonical: "/directors" } };

export default function DirectorsPage() {
  return (
    <>
      <PageBanner title="Our Directors" text="The people guiding AEH Education Hub." />
      <section className="section">
        <div className="container"><div className="grid grid-3 trio">{DIRECTORS.map((d) => <DirectorCard key={d.name} d={d} />)}</div></div>
      </section>
    </>
  );
}
