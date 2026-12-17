import type { Metadata } from "next";
import { TeacherSettings } from "@/components/portal/teacher";

export const metadata: Metadata = { title: "Class Link & Schedule" };

export default function Page() {
  return <TeacherSettings />;
}
