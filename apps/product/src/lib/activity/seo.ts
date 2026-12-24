import { getEnv } from "@daodao/config";
import { routing } from "@daodao/i18n/routing";
import type { Metadata } from "next";

const PRODUCT_ORIGIN = "https://app.daodao.so";

export function isPublicProductHost(host: string | null) {
  return host?.toLowerCase() === "app.daodao.so" && getEnv("NODE_ENV") === "production";
}

export function activityPath(locale: string, cohortId?: number) {
  const prefix = locale === "en" ? "/en" : "";
  return cohortId === undefined ? `${prefix}/activities` : `${prefix}/activities/${cohortId}`;
}

export function activityUrl(locale: string, cohortId?: number) {
  return new URL(activityPath(locale, cohortId), PRODUCT_ORIGIN).href;
}

export const ACTIVITY_SITEMAP_URL = new URL("/sitemap.xml", PRODUCT_ORIGIN).href;

function activityMetadata(
  title: string,
  description: string,
  url: string,
  index: boolean
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index, follow: index },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: [{ url: new URL("/icons/icon-256x256.png", PRODUCT_ORIGIN).href }],
    },
  };
}

export function activityListMetadata(
  locale: string,
  title: string,
  description: string,
  index: boolean
): Metadata {
  const metadata = activityMetadata(title, description, activityUrl(locale), index);
  metadata.alternates = {
    ...metadata.alternates,
    languages: Object.fromEntries(
      routing.locales.map((language) => [language, activityUrl(language)])
    ),
  };
  return metadata;
}

export function activityDetailMetadata(
  activity: { id: number; displayName: string; tagline: string | null; description: string | null },
  fallbackDescription: string,
  index: boolean
): Metadata {
  const summary = activity.tagline?.trim() || activity.description?.trim() || fallbackDescription;
  const description = Array.from(summary.replace(/\s+/g, " ")).slice(0, 160).join("");
  // The activity content comes from one source for both UI languages.
  return activityMetadata(
    activity.displayName,
    description,
    activityUrl(routing.defaultLocale, activity.id),
    index
  );
}
