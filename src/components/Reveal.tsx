"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Fades in elements with the `fade-in` class as they scroll into view, including ones added later.
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    document.documentElement.classList.add("reveal-on");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } }),
      { threshold: 0.1 },
    );
    const scan = () => document.querySelectorAll(".fade-in:not(.visible)").forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);
  return null;
}
