"use client";

import { useTranslations } from "@daodao/i18n";
import { ExploreLink } from "@/components/explore/explore-link";

export function ExploreRow({ showChallenge }: { showChallenge: boolean }) {
  const t = useTranslations("dashboard");

  return (
    <div className="flex items-center gap-2 text-[13px] text-text-dark/65 mb-5">
      {showChallenge && (
        <>
          <ExploreLink href="/challenges" label={t("explore_challenge")} />
          <span className="text-text-dark/20">·</span>
        </>
      )}
      <ExploreLink href="/activities" label={t("explore_activity")} />
    </div>
  );
}
