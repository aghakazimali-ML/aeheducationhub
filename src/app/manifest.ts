import type { MetadataRoute } from "next";
import { SITE } from "@/content/site";

// Lets students, teachers and admins install the portal on their phone or computer like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/portal",
    name: SITE.name,
    short_name: "AEH Portal",
    description: "Your AEH Education Hub portal: live classes, timetable, attendance and announcements.",
    start_url: "/portal",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fcf8f3",
    theme_color: "#a9606f",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My timetable", url: "/portal/student/timetable" },
      { name: "Teacher portal", url: "/portal/teacher" },
    ],
  };
}
