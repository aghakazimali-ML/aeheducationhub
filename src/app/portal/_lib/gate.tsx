import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { getProfile, PORTAL_HOME } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { LOGIN_PATH } from "@/lib/paths";
import { MeProvider } from "@/components/portal/context";

const ALLOWED: Record<Role, Role[]> = { student: ["student"], teacher: ["teacher"], admin: ["admin"], parent: ["parent"] };

async function Gate({ kind, children }: { kind: Role; children: ReactNode }) {
  const me = await getProfile();
  if (!me) redirect(LOGIN_PATH[kind]);
  if (!ALLOWED[kind].includes(me.role)) redirect(PORTAL_HOME[me.role]);
  return <MeProvider me={me}>{children}</MeProvider>;
}

/** Checks on the server that the signed-in user may open this portal, then renders it. */
export function PortalGate({ kind, children }: { kind: Role; children: ReactNode }) {
  return (
    <Suspense fallback={<section className="section portal-section"><div className="container"><p className="muted">Loading your portal…</p></div></section>}>
      <Gate kind={kind}>{children}</Gate>
    </Suspense>
  );
}
