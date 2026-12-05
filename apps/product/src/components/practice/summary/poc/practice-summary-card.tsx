"use client";

import { HorizontalFullSvg } from "@daodao/assets";
import { useTranslations } from "@daodao/i18n";
import { cn } from "@daodao/ui/lib/utils";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { forwardRef, useId } from "react";
import type { PracticeSummaryPocData } from "./types";

function AchievementRibbon() {
  const goldGradientId = useId();

  return (
    <div className="pointer-events-none absolute right-4 top-4 z-10 h-[60px] w-[48px] text-[#D99B16]">
      <svg aria-hidden="true" viewBox="0 0 100 126" className="size-full">
        <defs>
          <linearGradient id={goldGradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F4C542" />
            <stop offset="100%" stopColor="#D99B16" />
          </linearGradient>
        </defs>
        <path d="M28 62L16 120L36 108L45 125L57 66Z" fill={`url(#${goldGradientId})`} />
        <path d="M53 66L65 125L75 108L94 120L72 62Z" fill={`url(#${goldGradientId})`} />
        <path
          d="M50 2L58 10L68 5L73 16L85 15L86 27L97 32L92 43L99 52L90 61L92 73L80 76L76 88L64 83L55 93L47 84L35 89L30 78L18 79L18 67L7 62L12 51L2 42L12 33L8 22L20 19L23 7L35 12L43 2Z"
          fill={`url(#${goldGradientId})`}
        />
        <circle cx="50" cy="46" r="32" fill="none" stroke="white" strokeWidth="1.5" />
        <circle
          cx="50"
          cy="46"
          r="21"
          fill={`url(#${goldGradientId})`}
          stroke="white"
          strokeWidth="1.5"
        />
        <circle cx="50" cy="14" r="2.7" fill="white" />
        <circle cx="60" cy="15.6" r="2.7" fill="white" />
        <circle cx="69" cy="20.5" r="2.7" fill="white" />
        <circle cx="75.5" cy="28" r="2.7" fill="white" />
        <circle cx="80" cy="37" r="2.7" fill="white" />
        <circle cx="82" cy="46" r="2.7" fill="white" />
        <circle cx="80" cy="55" r="2.7" fill="white" />
        <circle cx="75.5" cy="64" r="2.7" fill="white" />
        <circle cx="69" cy="71.5" r="2.7" fill="white" />
        <circle cx="60" cy="76.4" r="2.7" fill="white" />
        <circle cx="50" cy="78" r="2.7" fill="white" />
        <circle cx="40" cy="76.4" r="2.7" fill="white" />
        <circle cx="31" cy="71.5" r="2.7" fill="white" />
        <circle cx="24.5" cy="64" r="2.7" fill="white" />
        <circle cx="20" cy="55" r="2.7" fill="white" />
        <circle cx="18" cy="46" r="2.7" fill="white" />
        <circle cx="20" cy="37" r="2.7" fill="white" />
        <circle cx="24.5" cy="28" r="2.7" fill="white" />
        <circle cx="31" cy="20.5" r="2.7" fill="white" />
        <circle cx="40" cy="15.6" r="2.7" fill="white" />
      </svg>
    </div>
  );
}

function truncateReflectionForCard(text: string, isLandscape: boolean) {
  const normalized = text.replace(/\s+/g, " ").trim();
  const containsCjk = /[\u3000-\u9fff]/.test(normalized);
  const maxLength = isLandscape ? (containsCjk ? 56 : 124) : containsCjk ? 180 : 320;
  const characters = Array.from(normalized);

  return characters.length > maxLength
    ? `${characters.slice(0, maxLength).join("").trimEnd()}...`
    : normalized;
}

interface FeaturedTag {
  tag: string;
  count: number;
}

function TagWordCloud({ tags, isLandscape }: { tags: FeaturedTag[]; isLandscape: boolean }) {
  const t = useTranslations("practice.summary_poc");
  const minCount = Math.min(...tags.map(({ count }) => count));
  const maxCount = Math.max(...tags.map(({ count }) => count));
  const useFixedLayout = tags.length <= 4;
  const fixedPositions = [
    "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-text-dark",
    "absolute left-[7%] top-[66%] -translate-y-1/2 text-[#6D8F27]",
    "absolute right-[7%] top-[22%] text-[#94651C]",
    "absolute right-[25%] bottom-[12%] [writing-mode:vertical-rl] text-logo-cyan",
  ];
  const listColors = ["text-text-dark", "text-[#6D8F27]", "text-[#94651C]"];

  return (
    <ul
      className={cn(
        "w-full flex-1 px-2 py-4",
        useFixedLayout
          ? "relative min-h-40"
          : "flex min-h-0 flex-col items-center justify-center gap-3",
        isLandscape ? "mt-2" : "mt-1"
      )}
      aria-label={t("summary_card_content_tags")}
    >
      {tags.map(({ tag, count }, index) => (
        <li
          key={tag}
          className={cn(
            "inline-flex whitespace-nowrap font-bold leading-none",
            useFixedLayout ? fixedPositions[index] : listColors[index % listColors.length]
          )}
          style={{
            fontSize: `${minCount === maxCount ? 16 : 12 + ((count - minCount) / (maxCount - minCount)) * 20}px`,
          }}
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}

interface PracticeSummaryCardProps {
  summary: PracticeSummaryPocData;
  featuredNote?: string;
  template?: "full" | "compact" | "landscape";
  showDateRange?: boolean;
  showReflection?: boolean;
  featuredTags?: FeaturedTag[];
  className?: string;
}

/**
 * 實踐完成摘要卡片元件
 * @description 可生成為圖片的摘要卡片，用於分享到社群媒體
 */
export const PracticeSummaryCard = forwardRef<HTMLDivElement, PracticeSummaryCardProps>(
  (
    {
      summary,
      featuredNote,
      template = "full",
      showDateRange = true,
      showReflection = true,
      featuredTags = [],
      className,
    },
    ref
  ) => {
    const t = useTranslations("practice.summary_poc");
    const isCompact = template === "compact";
    const isLandscape = template === "landscape";
    const totalDays =
      differenceInCalendarDays(parseISO(summary.endDate), parseISO(summary.startDate)) + 1;
    const reflectionNote = featuredNote ?? summary.topNotes[0] ?? "";
    const hasReflection = showReflection && Boolean(reflectionNote.trim());
    const hasTags = featuredTags.length > 0;
    const isAchievementOnly = !hasReflection && !hasTags;
    const cardReflection = truncateReflectionForCard(reflectionNote, isLandscape);
    const cohortAndOrganization = [summary.cohortName, summary.organizationName]
      .filter(Boolean)
      .join(" · ");

    const formatDate = (dateStr: string) => {
      if (!dateStr) return "";
      try {
        return format(parseISO(dateStr), "yyyy/MM/dd");
      } catch {
        return dateStr;
      }
    };

    return (
      <div
        ref={ref}
        className={cn(
          cn(
            "relative mx-auto overflow-hidden rounded-[22px] bg-[#F4F6F6]",
            isLandscape
              ? "aspect-[1.91/1] w-[640px]"
              : isAchievementOnly
                ? "aspect-[4/5] w-[280px]"
                : "aspect-[9/16] w-[280px]"
          ),
          className
        )}
      >
        <div className="h-1.5 bg-gradient-to-r from-logo-cyan to-logo-orange" />
        <AchievementRibbon />

        {isLandscape ? (
          <div className="grid h-[calc(100%_-_6px)] grid-cols-[1fr_1.15fr] gap-8 p-7">
            <div className="flex min-w-0 flex-col">
              <div className="flex min-w-0 flex-col items-start gap-1 pr-16">
                <div className="line-clamp-2 text-lg font-bold leading-snug text-logo-cyan">
                  {summary.userName}
                </div>
                {showDateRange && (
                  <div className="shrink-0 text-[10px] text-logo-gray">
                    {formatDate(summary.startDate)} → {formatDate(summary.endDate)}
                  </div>
                )}
                {cohortAndOrganization && (
                  <div className="line-clamp-1 text-xs text-logo-gray">{cohortAndOrganization}</div>
                )}
              </div>
              <h2 className="font-inter mt-6 line-clamp-3 text-text-dark">
                <span className="block text-xl font-semibold leading-tight">
                  {t("summary_card_achievement_prefix")}
                </span>
                <span className="block text-3xl font-bold leading-tight">
                  {summary.practiceName}
                </span>
              </h2>
              <div className="mt-auto border-t border-black/10 pt-3">
                <HorizontalFullSvg className="h-4 w-auto shrink-0" />
              </div>
            </div>

            <div className="flex min-w-0 flex-col justify-center">
              {hasReflection ? (
                <blockquote className="relative mt-6 border-l-2 border-logo-cyan pl-4 pr-20">
                  <span
                    aria-hidden="true"
                    className="absolute -left-1 -top-5 text-5xl font-bold leading-none text-logo-cyan/30"
                  >
                    “
                  </span>
                  <p className="line-clamp-5 break-words text-base leading-relaxed text-text-dark">
                    {cardReflection}
                  </p>
                </blockquote>
              ) : hasTags ? (
                <TagWordCloud tags={featuredTags} isLandscape />
              ) : (
                <div className="flex flex-1 items-center justify-center rounded-2xl bg-white/65 p-5">
                  <div className="grid w-full grid-cols-2 gap-5 text-center">
                    <div>
                      <div className="font-inter text-5xl font-extrabold leading-none text-text-dark">
                        {summary.checkInCount}
                      </div>
                      <div className="mt-2 text-sm text-logo-gray">
                        {t("summary_card_footprint_count")}
                      </div>
                    </div>
                    <div className="border-l border-black/10 pl-5">
                      <div className="font-inter text-5xl font-extrabold leading-none text-text-dark">
                        {totalDays}
                      </div>
                      <div className="mt-2 text-sm text-logo-gray">
                        {t("summary_stats_unit_days")}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {!isAchievementOnly && (
                <div className="mt-auto flex items-end justify-between border-t border-black/10 pt-4">
                  <div className="flex items-end gap-6">
                    <div>
                      <div className="font-inter text-4xl font-extrabold leading-none text-text-dark">
                        {summary.checkInCount}
                      </div>
                      <div className="mt-1 text-xs text-logo-gray">
                        {t("summary_card_footprint_count")}
                      </div>
                    </div>
                    <div className="border-l border-black/10 pl-6">
                      <div className="font-inter text-4xl font-extrabold leading-none text-text-dark">
                        {totalDays}
                      </div>
                      <div className="mt-1 text-xs text-logo-gray">
                        {t("summary_stats_unit_days")}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className={cn("flex h-[calc(100%_-_6px)] flex-col", isCompact ? "p-4" : "p-5")}>
            <div className="flex min-w-0 flex-col items-start gap-1 pr-14">
              <div className="line-clamp-2 text-base font-bold leading-snug text-logo-cyan">
                {summary.userName}
              </div>
              {showDateRange && (
                <div className="shrink-0 text-[9px] text-logo-gray">
                  {formatDate(summary.startDate)} → {formatDate(summary.endDate)}
                </div>
              )}
              {cohortAndOrganization && (
                <div className="line-clamp-1 text-[10px] text-logo-gray">
                  {cohortAndOrganization}
                </div>
              )}
            </div>
            <h2
              className={cn(
                "font-inter mt-3 line-clamp-3 shrink-0 pr-20 leading-tight text-text-dark",
                isCompact ? "mb-1" : "mb-2"
              )}
            >
              <span className="block text-base font-semibold">
                {t("summary_card_achievement_prefix")}
              </span>
              <span className="block text-xl font-bold">{summary.practiceName}</span>
            </h2>

            <div
              className={cn(
                "flex items-center",
                isAchievementOnly
                  ? "mt-3 mb-4 flex-1 justify-center rounded-2xl bg-white/70 px-4 py-5"
                  : "mb-3 justify-between border-y border-black/10 py-3"
              )}
            >
              <div className={cn("flex items-end", isAchievementOnly ? "gap-8" : "gap-5")}>
                <div>
                  <div
                    className={cn(
                      "font-inter font-extrabold leading-none text-text-dark",
                      isAchievementOnly ? "text-4xl" : "text-3xl"
                    )}
                  >
                    {summary.checkInCount}
                  </div>
                  <div className="mt-1 text-[9px] text-logo-gray">
                    {t("summary_card_footprint_count")}
                  </div>
                </div>
                <div
                  className={cn("border-l border-black/10", isAchievementOnly ? "pl-8" : "pl-5")}
                >
                  <div
                    className={cn(
                      "font-inter font-extrabold leading-none text-text-dark",
                      isAchievementOnly ? "text-4xl" : "text-3xl"
                    )}
                  >
                    {totalDays}
                  </div>
                  <div className="mt-1 text-[9px] text-logo-gray">
                    {t("summary_stats_unit_days")}
                  </div>
                </div>
              </div>
            </div>

            {hasReflection ? (
              <blockquote className="relative mt-1 flex min-h-0 flex-1 gap-2 overflow-hidden">
                <span
                  aria-hidden="true"
                  className="text-4xl font-bold leading-none text-logo-cyan/35"
                >
                  “
                </span>
                <p className="break-words pt-1 text-[11px] leading-tight text-text-dark">
                  {cardReflection}
                </p>
              </blockquote>
            ) : hasTags ? (
              <TagWordCloud tags={featuredTags} isLandscape={false} />
            ) : null}

            <div className="mt-auto border-t border-black/10 pt-3">
              <HorizontalFullSvg className="h-4 w-auto shrink-0" />
            </div>
          </div>
        )}
      </div>
    );
  }
);

PracticeSummaryCard.displayName = "PracticeSummaryCard";
