import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getProfile, PORTAL_HOME } from "@/lib/auth";

async function Go(): Promise<never> {
  const me = await getProfile();
  redirect(me ? PORTAL_HOME[me.role] : "/student-login");
}

// /portal sends each user to their own portal.
export default function PortalHome() {
  return <Suspense fallback={<p className="container section muted">Opening your portal…</p>}><Go /></Suspense>;
}
