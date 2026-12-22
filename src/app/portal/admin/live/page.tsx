import type { Metadata } from "next";
import { AdminLive } from "@/components/portal/live";

export const metadata: Metadata = { title: "Live Classes" };

export default function Page() {
  return <AdminLive />;
}
