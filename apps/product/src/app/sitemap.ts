import { apiErrorFromBody, getPublicActivityIndex } from "@daodao/api";
import { routing } from "@daodao/i18n/routing";
import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { activityUrl, isPublicProductHost } from "@/lib/activity/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isPublicProductHost((await headers()).get("host"))) return [];

  const entries = routing.locales.map((locale) => ({ url: activityUrl(locale) }));
  let afterId: number | undefined;
  do {
    const { response, data, error } = await getPublicActivityIndex(afterId);
    if (error || !response.ok || !data) {
      throw apiErrorFromBody(response.status, error, "Unable to load public activity index");
    }
    const { ids, nextAfterId } = data.data;
    for (const id of ids) {
      entries.push({ url: activityUrl(routing.defaultLocale, id) });
    }
    if (nextAfterId !== null && nextAfterId <= (afterId ?? 0)) {
      throw new Error("Public activity index cursor did not advance");
    }
    afterId = nextAfterId ?? undefined;
  } while (afterId !== undefined);

  return entries;
}
