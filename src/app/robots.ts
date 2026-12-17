import type { MetadataRoute } from "next";
import { SITE } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/portal", "/auth", "/reset-password"] },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
