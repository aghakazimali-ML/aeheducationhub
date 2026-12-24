"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { LOGIN_PATH } from "@/lib/paths";
import { useMe } from "./context";
import { InstallApp, ThemeToggle } from "./Theme";

export type NavLink = { href: string; label: string };

const TITLES = { student: "Student Portal", teacher: "Teacher Portal", admin: "Admin Panel", parent: "Parent Portal" };

export function PortalShell({ kind, nav, toolbar, children }: { kind: keyof typeof TITLES; nav: NavLink[]; toolbar?: ReactNode; children: ReactNode }) {
  const { me } = useMe();
  const path = usePathname();
  const router = useRouter();

  async function signOut() {
    await supabaseBrowser().auth.signOut();
    router.replace(LOGIN_PATH[kind]);
    router.refresh();
  }

  return (
    <section className="section portal-section">
      <div className="container">
        <div className="portal-head">
          <div>
            <span className="eyebrow">{TITLES[kind]}</span>
            <h1>Welcome, {me.full_name || me.email}</h1>
          </div>
          <div className="btn-row">
            <InstallApp />
            <ThemeToggle />
            {me.role === "admin" && (
              kind === "admin"
                ? <Link className="btn btn-outline btn-sm" href="/portal/teacher">Teacher view</Link>
                : <Link className="btn btn-outline btn-sm" href="/portal/admin">Admin panel</Link>
            )}
            <button className="btn btn-outline btn-sm" onClick={signOut}>Sign out</button>
          </div>
        </div>
        {toolbar}
        <div className="portal-shell">
          <nav className="portal-nav">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className={path === n.href ? "active" : undefined}>{n.label}</Link>
            ))}
          </nav>
          <section className="portal-main">{children}</section>
        </div>
      </div>
    </section>
  );
}
