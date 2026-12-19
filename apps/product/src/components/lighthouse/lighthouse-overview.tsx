"use client";

import {
  type LighthouseOrganizationCohortType,
  useLighthouseActivities,
  useLighthouseOrganizationCohorts,
} from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { ArrowRight, ArrowUpRight, ChevronDown, Pencil, Users } from "lucide-react";
import { LIGHTHOUSE_COHORT_OVERVIEW_QUERY } from "@/constants/lighthouse-cohort-entry";
import { getCohortScheduleStatus } from "@/utils/cohort-schedule-status";
import { CohortActivityStats } from "./cohort-activity-stats";
import { CohortStatusBadge } from "./cohort-status-badge";
import {
  LighthouseDemoVisibilitySwitch,
  useLighthouseDemoVisible,
} from "./lighthouse-demo-visibility";
import { useLighthouseOrganization } from "./lighthouse-organization-context";
import { LighthouseOverviewEmpty } from "./lighthouse-overview-empty";
import { lighthouseSampleHref } from "./lighthouse-sample-paths";

function CohortCard({
  cohort,
  showSummary = false,
}: {
  cohort: LighthouseOrganizationCohortType;
  showSummary?: boolean;
}) {
  const { href, organization } = useLighthouseOrganization();
  const t = useTranslations("lighthouse");
  const isUpcoming = getCohortScheduleStatus(cohort, organization?.timezone) === "upcoming";
  const activity = useLighthouseActivities(
    showSummary ? cohort.programId : undefined,
    showSummary ? cohort.id : undefined,
    { limit: 1 }
  );
  const cohortPath = `/lighthouse/programs/${cohort.programId}/cohorts/${cohort.id}`;
  const manageHref = `${cohortPath}/dashboard${LIGHTHOUSE_COHORT_OVERVIEW_QUERY}`;
  const activityHref = `${cohortPath}/feed${LIGHTHOUSE_COHORT_OVERVIEW_QUERY}`;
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
          <CohortStatusBadge cohort={cohort} />
          <div className="mt-2 flex items-center gap-2">
            <h3
              id={`cohort-card-${cohort.id}-title`}
              className="truncate text-lg font-semibold tracking-[-0.02em] sm:text-xl"
            >
              {cohort.displayName}
            </h3>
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
      {isUpcoming && (
        <p className="pointer-events-none relative mt-3 flex items-center gap-2 text-sm font-medium text-[#345E5B]">
          <Users className="size-4 shrink-0" aria-hidden="true" />
          {t("overview_joined_count", { count: cohort.joinedCount })}
        </p>
      )}
      {showSummary && (
        <div className="pointer-events-none relative mt-4 border-t border-[#DDEFED]">
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <p className="text-xs font-medium text-[#456B68]">{t("overview_activity_period")}</p>
            <CustomLink
              href={activityHref}
              aria-label={t("overview_view_activity_for", { name: cohort.displayName })}
              className="pointer-events-auto inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-[#0D7773] hover:bg-[#E7FAF7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-logo-cyan"
            >
              {t("overview_view_activity")}
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </CustomLink>
          </div>
          {activity.error || activity.validationError ? (
            <p className="text-xs text-[#456B68]">{t("overview_activity_unavailable")}</p>
          ) : (
            <CohortActivityStats
              stats={activity.data?.data.stats}
              isLoading={activity.isLoading}
              compact
            />
          )}
        </div>
      )}
    </article>
  );
}

function formatOverviewDate(value: string): string {
  return value.slice(0, 10).replaceAll("-", "/");
}

function OverviewCohortSection({
  headingId,
  title,
  cohorts,
  showSummary = false,
  collapsible = false,
}: {
  headingId: string;
  title: string;
  cohorts: LighthouseOrganizationCohortType[];
  showSummary?: boolean;
  collapsible?: boolean;
}) {
  if (!cohorts.length) return null;

  const cards = (
    <div className="grid gap-4 lg:grid-cols-2">
      {cohorts.map((cohort) => (
        <CohortCard key={cohort.id} cohort={cohort} showSummary={showSummary} />
      ))}
    </div>
  );

  if (collapsible) {
    return (
      <details className="group/overview-section mt-8" aria-labelledby={headingId}>
        <summary className="mb-4 flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg pr-2 text-xl font-semibold hover:bg-[#E7FAF7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-logo-cyan [&::-webkit-details-marker]:hidden">
          <h2 id={headingId}>{title}</h2>
          <ChevronDown
            className="size-5 shrink-0 text-[#0D7773] transition-transform group-open/overview-section:rotate-180 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </summary>
        {cards}
      </details>
    );
  }

  return (
    <section className="mt-8" aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-4 text-xl font-semibold">
        {title}
      </h2>
      {cards}
    </section>
  );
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
  const activeCohorts: LighthouseOrganizationCohortType[] = [];
  const otherCohorts: LighthouseOrganizationCohortType[] = [];
  const endedCohorts: LighthouseOrganizationCohortType[] = [];
  const now = new Date();
  for (const cohort of allCohorts ?? []) {
    const status = getCohortScheduleStatus(cohort, organization?.timezone, now);
    if (status === "archived") continue;
    if (status === "in_progress") activeCohorts.push(cohort);
    else if (status === "ended") endedCohorts.push(cohort);
    else otherCohorts.push(cohort);
  }
  const hasCohorts = activeCohorts.length + otherCohorts.length + endedCohorts.length > 0;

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
      {!isLoading && !loadFailed && allCohorts && !hasCohorts && (
        <LighthouseOverviewEmpty showDemo={showDemo} />
      )}
      <OverviewCohortSection
        headingId="overview-in-progress"
        title={t("overview_in_progress_count", { count: activeCohorts.length })}
        cohorts={activeCohorts}
        showSummary
      />
      <OverviewCohortSection
        headingId="overview-other-cohorts"
        title={t("overview_other_cohorts")}
        cohorts={otherCohorts}
      />
      <OverviewCohortSection
        headingId="overview-ended-cohorts"
        title={t("overview_ended_count", { count: endedCohorts.length })}
        cohorts={endedCohorts}
        collapsible
      />
      {hasCohorts && (
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          {showDemo && (
            <Button asChild variant="outline" size="sm">
              <CustomLink href={href(lighthouseSampleHref())}>{t("sample_open")}</CustomLink>
            </Button>
          )}
          <LighthouseDemoVisibilitySwitch />
        </div>
      )}
    </div>
  );
}
