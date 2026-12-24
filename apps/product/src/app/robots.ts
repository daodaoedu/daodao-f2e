import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { ACTIVITY_SITEMAP_URL, isPublicProductHost } from "@/lib/activity/seo";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (!isPublicProductHost((await headers()).get("host"))) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return { rules: { userAgent: "*", allow: "/" }, sitemap: ACTIVITY_SITEMAP_URL };
}
