import type { Metadata } from "next";
import { Suspense } from "react";
import { Login } from "@/components/portal/Login";

export const metadata: Metadata = { title: "Admin Login", robots: { index: false } };

export default function Page() {
  return <Suspense><Login role="admin" /></Suspense>;
}
