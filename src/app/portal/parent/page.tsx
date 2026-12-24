import type { Metadata } from "next";
import { ParentOverview } from "@/components/portal/parent";

export const metadata: Metadata = { title: "Parent Portal" };

export default function Page() {
  return <ParentOverview />;
}
