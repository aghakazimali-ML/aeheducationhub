import type { Metadata } from "next";
import { CategoryPage } from "@/components/CategoryPage";

export const metadata: Metadata = { title: "O Levels", description: "Cambridge O Level and IGCSE tuition at AEH Education Hub across sciences, mathematics, languages, humanities and commerce.", alternates: { canonical: "/o-levels" } };

export default function OLevelsPage() {
  return (
    <CategoryPage
      title="O Levels"
      banner="Subject-wise Cambridge O Level and IGCSE tuition with past-paper practice."
      lead="Our O Level programme builds strong foundations for Cambridge O Level and IGCSE examinations with live classes, topical past papers, mock exams and personal feedback."
      tables={[{ title: "O Level & IGCSE Subjects", category: "o-levels" }]}
      categories={["o-levels"]}
    />
  );
}
