import { getTranslations } from "@daodao/i18n/server";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { ExploreActivities } from "@/components/activity/explore-activities";
import { loadPublicActivities } from "@/lib/activity/public-data";
import { activityListMetadata, isPublicProductHost } from "@/lib/activity/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/activities">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "explore_activities" });
  return activityListMetadata(
    locale,
    t("meta_title"),
    t("page_subtitle"),
    isPublicProductHost((await headers()).get("host"))
  );
}

export default async function ExploreActivitiesPage() {
  const activities = await loadPublicActivities();
  return <ExploreActivities initialActivities={activities.data} initialMeta={activities.meta} />;
}
