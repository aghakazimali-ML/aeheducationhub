import type { MetadataRoute } from "next";
import { getCourses } from "@/lib/courses";
import { WORKSHOPS } from "@/content/workshops";
import { SITE } from "@/content/site";

const PAGES = ["", "/courses", "/a-levels", "/o-levels", "/fsc-matric", "/workshops", "/about", "/directors", "/teachers", "/testimonials", "/contact", "/register", "/faqs", "/terms", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (p: string) => `${SITE.url}${p}`;
  return [
    ...PAGES.map((p) => ({ url: u(p), changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8 })),
    ...getCourses().map((c) => ({ url: u(`/courses/${c.id}`), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...WORKSHOPS.map((w) => ({ url: u(`/workshops/${w.id}`), changeFrequency: "weekly" as const, priority: w.completed ? 0.4 : 0.7 })),
  ];
}
