import type { Metadata } from "next";
import { AdminParents } from "@/components/portal/fees";

export const metadata: Metadata = { title: "Parents" };

export default function Page() {
  return <AdminParents />;
}
