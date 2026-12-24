"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

const NAV: [label: string, href: string, match: string[]][] = [
  ["Home", "/", ["/"]],
  ["Courses", "/courses", ["/courses", "/a-levels", "/o-levels", "/fsc-matric"]],
  ["Workshops", "/workshops", ["/workshops"]],
  ["About", "/about", ["/about"]],
  ["Our Directors", "/directors", ["/directors"]],
  ["Teachers", "/teachers", ["/teachers"]],
  ["Testimonials", "/testimonials", ["/testimonials"]],
  ["Contact", "/contact", ["/contact"]],
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (m: string[]) => m.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(p + "/")));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-header">
      <div className="container nav">
        <Link className="brand" href="/" onClick={() => setOpen(false)} aria-label="AEH Education Hub home">
          <Image src="/logo.jpg" alt="" width={44} height={44} priority />
          <span>AEH<small>EDUCATION HUB</small></span>
        </Link>
        <nav aria-label="Main">
          <ul id="main-nav" className={`nav-links${open ? " open" : ""}`} onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
            {NAV.map(([label, href, match]) => (
              <li key={href}>
                <Link className={active(match) ? "active" : undefined} aria-current={active(match) ? "page" : undefined} href={href}>{label}</Link>
              </li>
            ))}
            <li className="mobile-only"><Link href="/student-login">Student Login</Link></li>
            <li className="mobile-only"><Link href="/parent-login">Parent Login</Link></li>
            <li className="mobile-only"><Link href="/teacher-login">Teacher Login</Link></li>
          </ul>
        </nav>
        <div className="nav-cta">
          <Link className="icon-btn" href="/courses#search" aria-label="Search courses"><Icon name="search" /></Link>
          <Link className="login-link" href="/student-login">Log in</Link>
          <Link className="btn btn-primary btn-sm" href="/register">Register Now</Link>
          <button className="menu-toggle" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </div>
    </header>
  );
}
