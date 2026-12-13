"use client";

import { useLighthouseCohort, useLighthouseTemplates } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { usePathname } from "@daodao/i18n/navigation";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { cn } from "@daodao/ui/lib/utils";
import { ChevronDown, ChevronLeft, Pencil } from "lucide-react";
import { useState } from "react";
import { LIGHTHOUSE_COHORT_OVERVIEW_QUERY } from "@/constants/lighthouse-cohort-entry";
import { CohortInfoPanel } from "./cohort-info-panel";
import { CopyCohortCheckInLink } from "./copy-cohort-check-in-link";
import { useLighthouseOrganization } from "./lighthouse-organization-context";

interface CohortShellProps {
  programId: number;
  cohortId: number;
  children: React.ReactNode;
}

/** 場次頁籤：儀表板、名單、今日焦點、動態、成果（#189 起動態與成果為正式頁面） */
const sections = ["dashboard", "roster", "focus", "feed", "outcome"] as const;

export function CohortShell({ programId, cohortId, children }: CohortShellProps) {
  const { href, cohortFromOverview } = useLighthouseOrganization();
  const t = useTranslations("lighthouse");
  const pathname = usePathname();
  const base = `/lighthouse/programs/${programId}/cohorts/${cohortId}`;
  const isDashboard = pathname.startsWith(`${base}/dashboard`);
  const cohort = useLighthouseCohort(programId, cohortId);
  const templatesQuery = useLighthouseTemplates(cohort.data?.data.organizationId);
  const cohortName = cohort.data?.data.displayName;
  const isArchived = cohort.data?.data.status === "archived";
  const returnPath = cohortFromOverview ? "/lighthouse" : "/lighthouse/programs";
  const returnLabel = cohortFromOverview ? "cohort_back_to_overview" : "cohort_back_to_programs";
  const entryQuery = cohortFromOverview ? LIGHTHOUSE_COHORT_OVERVIEW_QUERY : "";
  const [showCohortInfo, setShowCohortInfo] = useState(false);

  return (
    <div>
      <div className="sticky top-28 z-30 border-b border-[#CDEBE8] bg-white px-5 md:top-0 md:px-10">
        <nav
          className="mx-auto flex max-w-6xl gap-1 overflow-x-auto py-3"
          aria-label={t("cohort_navigation")}
        >
          {sections.map((section) => {
            const sectionHref = `${base}/${section}`;
            const isActive = pathname.startsWith(sectionHref);
            return (
              <CustomLink
                key={section}
                href={href(`${sectionHref}${entryQuery}`, cohort.data?.data.organizationId)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-logo-cyan",
                  isActive ? "bg-[#0D3036] text-white" : "text-[#456B68] hover:bg-[#EDF8F6]"
                )}
              >
                {t(`cohort_nav_${section}`)}
              </CustomLink>
            );
          })}
        </nav>
      </div>

      <header className="mx-auto w-full max-w-6xl px-5 pt-8 md:px-10">
        <CustomLink
          href={href(returnPath, cohort.data?.data.organizationId)}
          className="inline-flex items-center gap-1 rounded-full border border-[#CDEBE8] bg-white px-3 py-1.5 text-xs font-medium text-[#345E5B] hover:bg-[#EDF8F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-logo-cyan"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
          {t(returnLabel)}
        </CustomLink>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold leading-[1.45] tracking-[-0.04em] md:text-3xl">
            {cohortName ?? (cohort.isLoading ? t("loading") : t("cohorts_title"))}
          </h1>
          {cohort.data?.data && (
            <CopyCohortCheckInLink cohortId={cohortId} templates={templatesQuery.data?.data} />
          )}
          {!isArchived && (
            <CustomLink
              href={href(
                `/lighthouse/programs?edit=${cohortId}#cohort-${cohortId}`,
                cohort.data?.data.organizationId
              )}
              aria-label={t("cohort_edit")}
              title={t("cohort_edit")}
              className="grid size-8 place-items-center rounded-full border border-[#CDEBE8] bg-white text-[#0D7773] hover:bg-[#EDF8F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-logo-cyan"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
            </CustomLink>
          )}
          {isDashboard && cohort.data?.data && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={showCohortInfo}
              aria-controls="cohort-information"
              onClick={() => setShowCohortInfo((open) => !open)}
              className="h-auto gap-1.5 rounded-full border-[#CDEBE8] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D3036] hover:bg-logo-cyan hover:text-white"
            >
              {t("cohort_info_title")}
              <ChevronDown
                className={cn("size-3.5 transition-transform", showCohortInfo && "rotate-180")}
                aria-hidden="true"
              />
            </Button>
          )}
        </div>
        {isDashboard && showCohortInfo && cohort.data?.data && (
          <CohortInfoPanel cohort={cohort.data.data} />
        )}
      </header>

      {children}
    </div>
  );
}
