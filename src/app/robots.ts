import type { MetadataRoute } from "next";
import { canIndex, getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  if (!canIndex()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: getSiteUrl() + "/sitemap.xml",
  };
}
