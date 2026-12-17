import type { Metadata } from "next";
import { AdminEnrollments } from "@/components/portal/admin";

export const metadata: Metadata = { title: "Enrollments" };

export default function Page() {
  return <AdminEnrollments />;
}
