import type { Metadata } from "next";
import { CategoryPage } from "@/components/CategoryPage";

export const metadata: Metadata = { title: "A Levels", description: "Cambridge International AS & A Level tuition at AEH Education Hub: Mathematics, Physics, Chemistry, Biology, Business, Economics and more.", alternates: { canonical: "/a-levels" } };

export default function ALevelsPage() {
  return (
    <CategoryPage
      title="A Levels"
      banner="Cambridge International AS & A Level tuition with complete syllabus coverage and past-paper practice."
      lead="Our A Level programme prepares students for Cambridge International AS and A2 examinations with live classes, topical past papers, mock exams and personal feedback."
      tables={[{ title: "A Level Subjects", category: "a-levels" }]}
      categories={["a-levels"]}
    />
  );
}
