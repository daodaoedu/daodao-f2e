import { getTranslations } from "@daodao/i18n/server";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { ActivityDetail } from "@/components/activity/activity-detail";
import { loadPublicActivity } from "@/lib/activity/public-data";
import { activityDetailMetadata, activityPath, isPublicProductHost } from "@/lib/activity/seo";

type ActivityPageProps = PageProps<"/[locale]/activities/[cohortId]">;

function parseCohortId(value: string) {
  const id = Number(value);
  if (!/^\d+$/.test(value) || id < 1 || id > 2147483647) notFound();
  return id;
}

export async function generateMetadata({ params }: ActivityPageProps): Promise<Metadata> {
  const { locale, cohortId } = await params;
  const activity = await loadPublicActivity(parseCohortId(cohortId));
  if (!activity) notFound();
  const t = await getTranslations({ locale, namespace: "explore_activities" });
  return activityDetailMetadata(
    activity,
    t("meta_detail_description", { name: activity.displayName, host: activity.organizationName }),
    isPublicProductHost((await headers()).get("host"))
  );
}

export default async function ActivityDetailPage({ params }: ActivityPageProps) {
  const { locale, cohortId } = await params;
  const id = parseCohortId(cohortId);
  if (String(id) !== cohortId) permanentRedirect(activityPath(locale, id));
  const activity = await loadPublicActivity(id);
  if (!activity) notFound();
  return <ActivityDetail initialActivity={activity} />;
}
