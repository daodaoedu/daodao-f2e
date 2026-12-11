"use client";

import {
  type LighthouseOrganizationCohortType,
  useLighthouseOrganizationCohorts,
} from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { ArrowUpRight, Pencil } from "lucide-react";
import {
  LighthouseDemoVisibilitySwitch,
  useLighthouseDemoVisible,
} from "./lighthouse-demo-visibility";
import { useLighthouseOrganization } from "./lighthouse-organization-context";
import { LighthouseOverviewEmpty } from "./lighthouse-overview-empty";
import { lighthouseSampleHref } from "./lighthouse-sample-paths";

const STATUS_STYLES: Record<LighthouseOrganizationCohortType["status"], string> = {
  published: "text-[#0D7773]",
  draft: "text-[#5A7B79]",
  archived: "text-[#C03A3A]",
};

function CohortCard({ cohort }: { cohort: LighthouseOrganizationCohortType }) {
  const { href } = useLighthouseOrganization();
  const t = useTranslations("lighthouse");
  const manageHref = `/lighthouse/programs/${cohort.programId}/cohorts/${cohort.id}/dashboard`;
  const editHref = href(
    `/lighthouse/programs?edit=${cohort.id}#cohort-${cohort.id}`,
    cohort.organizationId
  );

  return (
    <article
      className="group relative min-w-0 rounded-3xl border border-[#CDEBE8] bg-white p-4 transition-transform hover:-translate-y-0.5 focus-within:-translate-y-0.5 sm:p-6"
      aria-labelledby={`cohort-card-${cohort.id}-title`}
    >
      <CustomLink
        href={manageHref}
        className="absolute inset-0 rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-logo-cyan"
        aria-label={`${t("manage_cohort")}：${cohort.displayName}`}
      >
        <span className="sr-only">{t("manage_cohort")}</span>
      </CustomLink>

      <div className="pointer-events-none relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className={`text-xs font-medium ${STATUS_STYLES[cohort.status]}`}>
            {t(`cohort_status_${cohort.status}`)}
          </span>
          <div className="mt-2 flex items-center gap-2">
            <h2
              id={`cohort-card-${cohort.id}-title`}
              className="truncate text-lg font-semibold tracking-[-0.02em] sm:text-xl"
            >
              {cohort.displayName}
            </h2>
            {cohort.status !== "archived" && (
              <Button
                asChild
                variant="outline"
                size="icon"
                className="pointer-events-auto relative z-10 size-7 rounded-full border-[#CDEBE8] text-[#0D7773]"
              >
                <CustomLink href={editHref} aria-label={t("cohort_edit")} title={t("cohort_edit")}>
                  <Pencil className="size-3.5" aria-hidden="true" />
                </CustomLink>
              </Button>
            )}
          </div>
          <p className="mt-1 break-words text-[11px] text-[#78928F] sm:text-xs">
            {formatOverviewDate(cohort.startDate)} — {formatOverviewDate(cohort.endDate)}
          </p>
        </div>
        <CustomLink
          href={manageHref}
          className="pointer-events-auto relative z-10 grid size-8 place-items-center rounded-full text-[#0D7773] hover:bg-[#EDF8F6]"
          aria-label={t("manage_cohort")}
          title={t("manage_cohort")}
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </CustomLink>
      </div>
    </article>
  );
}

function formatOverviewDate(value: string): string {
  return value.slice(0, 10).replaceAll("-", "/");
}

export function LighthouseOverview() {
  const { href, organization } = useLighthouseOrganization();
  const t = useTranslations("lighthouse");
  const showDemo = useLighthouseDemoVisible();
  const {
    cohorts: allCohorts,
    error,
    validationError,
    isLoading,
  } = useLighthouseOrganizationCohorts(organization?.id);
  const loadFailed = error || validationError;
  // 封存中的場次改由「封存」頁列出（FR-ARC-04 主要列表需排除封存項目）
  const cohorts = allCohorts?.filter((cohort) => cohort.status !== "archived");

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-5 sm:py-10 md:px-10 md:py-14">
      <header>
        <h1 className="text-2xl font-semibold leading-[1.08] tracking-[-0.045em] md:text-4xl">
          {t("overview_title")}
        </h1>
        <div className="mt-3 text-right">
          <CustomLink
            href={href("/lighthouse/programs")}
            className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-[#0D7773] hover:bg-[#EDF8F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-logo-cyan"
          >
            {t("nav_programs")}
          </CustomLink>
        </div>
      </header>
      {isLoading && <p className="mt-6 text-sm text-[#5A7B79]">{t("loading")}</p>}
      {!isLoading && loadFailed && (
        <output className="mt-6 block text-sm text-muted-foreground">
          {t("sample_overview_load_error")}
        </output>
      )}
      {!isLoading && !loadFailed && cohorts?.length === 0 && (
        <LighthouseOverviewEmpty showDemo={showDemo} />
      )}
      {cohorts && cohorts.length > 0 && (
        <>
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            {cohorts.map((cohort) => (
              <CohortCard key={cohort.id} cohort={cohort} />
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            {showDemo && (
              <Button asChild variant="outline" size="sm">
                <CustomLink href={href(lighthouseSampleHref())}>{t("sample_open")}</CustomLink>
              </Button>
            )}
            <LighthouseDemoVisibilitySwitch />
          </div>
        </>
      )}
    </div>
  );
}
