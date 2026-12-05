"use client";

import { toShowcaseCheckIn, useLearnerCohortFeed, useReactionsBatch } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { Spinner } from "@daodao/ui/components/spinner";
import { CheckInShowcaseCard } from "@/components/showcase";
import { CohortCheckinsLink } from "./cohort-checkins-link";

export function CohortFeedPreview({ cohortId }: { cohortId: number }) {
  const t = useTranslations("cohort");
  const feed = useLearnerCohortFeed(cohortId, 2);
  const items = feed.data?.data.items;
  const reactions = useReactionsBatch({
    targetType: "checkin",
    targetIds: items?.map((item) => item.id) ?? [],
  });

  return (
    <section aria-labelledby="cohort-checkins-heading" className="mt-6">
      <header className="mb-2 flex items-center justify-between gap-3">
        <h2 id="cohort-checkins-heading" className="text-base font-semibold text-text-dark">
          {t("view_cohort_checkins")}
        </h2>
        {!!items?.length && <CohortCheckinsLink cohortId={cohortId} viewAll />}
      </header>
      {items?.length ? (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id}>
              <CheckInShowcaseCard
                {...toShowcaseCheckIn(item)}
                showCover={false}
                batchReactionData={reactions.data?.data?.[item.id]}
                onReactionMutate={() => void reactions.mutate()}
              />
            </li>
          ))}
        </ul>
      ) : feed.error || feed.validationError ? (
        <p role="alert" className="text-sm text-text-dark">
          {t("load_failed")}{" "}
          <Button variant="link" size="sm" onClick={() => void feed.mutate()}>
            {t("retry")}
          </Button>
        </p>
      ) : feed.isLoading ? (
        <Spinner aria-label={t("loading")} />
      ) : (
        <p className="text-sm text-text-dark/70">{t("feed_empty")}</p>
      )}
    </section>
  );
}
