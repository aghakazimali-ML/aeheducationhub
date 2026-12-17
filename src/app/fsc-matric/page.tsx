import type { Metadata } from "next";
import { CategoryPage } from "@/components/CategoryPage";

export const metadata: Metadata = { title: "FSC & Matric", description: "Matric (9th & 10th) and FSC Part 1 & 2 Pre-Medical and Pre-Engineering board preparation at AEH Education Hub.", alternates: { canonical: "/fsc-matric" } };

export default function FscMatricPage() {
  return (
    <CategoryPage
      title="FSC & Matric"
      banner="Board exam preparation for Matric (9th & 10th) and FSC Part 1 & 2, Pre-Medical and Pre-Engineering."
      lead="Complete board preparation for Matric and Intermediate students, covering every chapter, board-pattern papers and regular tests."
      tables={[
        { id: "matric", title: "Matric (9th & 10th)", category: "matric" },
        { id: "fsc", title: "FSC Part 1 & 2", category: "fsc" },
      ]}
      categories={["matric", "fsc"]}
    />
  );
}
