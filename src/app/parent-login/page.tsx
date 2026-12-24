import type { Metadata } from "next";
import { Suspense } from "react";
import { Login } from "@/components/portal/Login";

export const metadata: Metadata = { title: "Parent Login" };

export default function Page() {
  return <Suspense><Login role="parent" /></Suspense>;
}
