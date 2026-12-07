"use client";

import { HorizontalFullSvg } from "@daodao/assets";
import { useTranslations } from "@daodao/i18n";
import { cn } from "@daodao/ui/lib/utils";
import { format, parseISO } from "date-fns";
import { forwardRef, useId, useLayoutEffect, useRef } from "react";
import type { PracticeSummaryView } from "@/utils/practice-summary";
import { getSummaryTagCloud } from "@/utils/practice-summary-tag-cloud";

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

/** Fit public check-in text to its fixed quote frame using a literal ellipsis. */
function CardNoteExcerpt({ text, landscape = false }: { text: string; landscape?: boolean }) {
  const paragraphRef = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const element = paragraphRef.current;
    const frame = element?.parentElement;
    if (!element || !frame) return;
    let active = true;
    let lastWidth = 0;
    let lastHeight = 0;
    let lastParagraphWidth = 0;
    const fitExcerpt = () => {
      if (!active) return;
      const textNode = element.firstChild;
      if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
      const frameBounds = frame.getBoundingClientRect();
      lastWidth = frameBounds.width;
      lastHeight = frameBounds.height;
      lastParagraphWidth = element.getBoundingClientRect().width;
      const lineLimit = landscape
        ? Number.parseFloat(getComputedStyle(element).lineHeight) * 5
        : element.clientHeight;
      const fits = () => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const bounds = range.getBoundingClientRect();
        return (
          element.scrollHeight <= Math.min(element.clientHeight, lineLimit) &&
          element.scrollWidth <= element.clientWidth &&
          bounds.bottom <= frame.getBoundingClientRect().bottom &&
          bounds.right <= element.getBoundingClientRect().right
        );
      };
      // Keep React's text node in place while measuring; later prop updates
      // still target the same node before this layout effect refits it.
      textNode.nodeValue = text;
      if (fits()) return;

      // Existing normalized character caps remain upper bounds. Only visual
      // overflow shortens further, and literal dots survive PNG serialization.
      const characters = Array.from(text.replace(/\.\.\.$/, ""));
      let minimum = 0;
      let maximum = characters.length;
      let excerpt = "...";
      while (minimum <= maximum) {
        const count = Math.floor((minimum + maximum) / 2);
        const candidate = `${characters.slice(0, count).join("").trimEnd()}...`;
        textNode.nodeValue = candidate;
        if (fits()) {
          excerpt = candidate;
          minimum = count + 1;
        } else {
          maximum = count - 1;
        }
      }
      textNode.nodeValue = excerpt;
    };
    fitExcerpt();
    // The flex/min-h-0 frame is independent of its text, so observing its
    // width/height does not turn excerpt updates into a resize feedback loop.
    const observer = new ResizeObserver(() => {
      if (
        frame.getBoundingClientRect().width !== lastWidth ||
        frame.getBoundingClientRect().height !== lastHeight ||
        element.getBoundingClientRect().width !== lastParagraphWidth
      )
        fitExcerpt();
    });
    observer.observe(frame);
    observer.observe(element);
    void document.fonts.ready.then(fitExcerpt);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [text, landscape]);

  return (
    <p
      ref={paragraphRef}
      className={cn(
        "min-h-0 min-w-0 flex-1 overflow-hidden break-words text-text-dark",
        landscape ? "text-base leading-relaxed" : "pt-1 text-[11px] leading-tight"
      )}
    >
      {text}
    </p>
  );
}

/** Keep exported metadata within two lines with an explicit raster-safe ellipsis. */
function CardMetadata({ text, landscape = false }: { text: string; landscape?: boolean }) {
  const metadataRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = metadataRef.current;
    const textNode = element?.firstChild;
    if (!element || !textNode) return;
    let active = true;
    let lastWidth = 0;
    const fitMetadata = () => {
      if (!active) return;
      lastWidth = element.clientWidth;
      const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
      const fits = () =>
        element.getBoundingClientRect().height <= lineHeight * 2 + 0.5 &&
        element.scrollWidth <= element.clientWidth;
      textNode.nodeValue = text;
      if (fits()) return;
      const characters = Array.from(text);
      let minimum = 0;
      let maximum = characters.length;
      let excerpt = "...";
      while (minimum <= maximum) {
        const count = Math.floor((minimum + maximum) / 2);
        const candidate = `${characters.slice(0, count).join("").trimEnd()}...`;
        textNode.nodeValue = candidate;
        if (fits()) {
          excerpt = candidate;
          minimum = count + 1;
        } else {
          maximum = count - 1;
        }
      }
      textNode.nodeValue = excerpt;
    };
    fitMetadata();
    const observer = new ResizeObserver(() => {
      if (element.clientWidth !== lastWidth) fitMetadata();
    });
    observer.observe(element);
    void document.fonts.ready.then(fitMetadata);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [text]);

  return (
    <div
      ref={metadataRef}
      className={cn(
        "max-w-full shrink-0 text-logo-gray [overflow-wrap:anywhere]",
        landscape ? "text-xs" : "text-[10px]"
      )}
    >
      {text}
    </div>
  );
}

/** Keep the full practice name inside the fixed export without relying on line clamping. */
function PracticeCardTitle({
  title,
  label,
  landscape = false,
  basic = false,
}: {
  title: string;
  label: string;
  landscape?: boolean;
  basic?: boolean;
}) {
  const titleRef = useRef<HTMLSpanElement>(null);
  const maxFontSize = landscape ? 30 : 20;
  let maxHeight = 116;
  if (landscape) maxHeight = 145;
  else if (basic) maxHeight = 92;

  useLayoutEffect(() => {
    const element = titleRef.current;
    if (!element || !title || !label) return;
    const card = element.closest<HTMLElement>("[data-practice-summary-card]");
    let active = true;
    let lastWidth = 0;

    const fitTitle = () => {
      if (!active) return;
      lastWidth = element.getBoundingClientRect().width;
      // Measure the rendered font, including CJK, emoji and unbroken identifiers.
      let minimum = 10;
      let maximum = maxFontSize;
      element.style.fontSize = `${minimum}px`;
      for (let attempt = 0; attempt < 7; attempt += 1) {
        const candidate = (minimum + maximum) / 2;
        element.style.fontSize = `${candidate}px`;
        const fits =
          element.scrollHeight <= maxHeight &&
          element.scrollWidth <= element.clientWidth &&
          (!card || card.scrollHeight <= card.clientHeight);
        if (fits) minimum = candidate;
        else maximum = candidate;
      }
      element.style.fontSize = `${minimum}px`;
    };

    fitTitle();
    const resizeObserver = new ResizeObserver(() => {
      if (element.getBoundingClientRect().width !== lastWidth) fitTitle();
    });
    resizeObserver.observe(element);
    void document.fonts.ready.then(fitTitle);
    return () => {
      active = false;
      resizeObserver.disconnect();
    };
  }, [maxFontSize, maxHeight, title, label]);

  return (
    <span
      ref={titleRef}
      className="block max-w-full leading-[1.2] [overflow-wrap:anywhere]"
      style={{ fontSize: maxFontSize }}
    >
      <span className={cn("block font-semibold", landscape ? "text-[0.666667em]" : "text-[0.8em]")}>
        {label}
      </span>
      <span className="block font-bold">{title}</span>
    </span>
  );
}

interface FeaturedTag {
  tag: string;
  count: number;
}

function TagWordCloud({ tags, isLandscape }: { tags: FeaturedTag[]; isLandscape: boolean }) {
  const t = useTranslations("practice.summary_view");
  const cloud = getSummaryTagCloud(tags);

  const cloudRef = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const element = cloudRef.current;
    if (!element || tags.length === 0) return;
    let active = true;
    const fitCloud = () => {
      if (!active) return;
      const bounds = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const top = bounds.top + Number.parseFloat(style.paddingTop);
      const bottom = bounds.bottom - Number.parseFloat(style.paddingBottom);
      let minimum = 0.01;
      let maximum = 1;
      const fits = () =>
        Array.from(element.children).every((child) => {
          const rect = child.getBoundingClientRect();
          return (
            child.scrollWidth <= child.clientWidth + 1 &&
            rect.top >= top - 1 &&
            rect.bottom <= bottom + 1 &&
            rect.left >= bounds.left &&
            rect.right <= bounds.right
          );
        });
      element.style.setProperty("--summary-tag-scale", "1");
      if (fits()) return;
      // Scale every tag together so frequency ratios survive a fixed-size export.
      for (let attempt = 0; attempt < 9; attempt += 1) {
        const candidate = (minimum + maximum) / 2;
        element.style.setProperty("--summary-tag-scale", String(candidate));
        if (fits()) minimum = candidate;
        else maximum = candidate;
      }
      element.style.setProperty("--summary-tag-scale", String(minimum));
    };
    fitCloud();
    const observer = new ResizeObserver(fitCloud);
    observer.observe(element);
    void document.fonts.ready.then(fitCloud);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [tags]);

  return (
    <ul
      ref={cloudRef}
      className={cn(
        "w-full flex-1 px-2 py-4",
        cloud.containerClassName,
        isLandscape ? "mt-2" : "mt-1"
      )}
      aria-label={t("summary_card_content_tags")}
    >
      {cloud.entries.map(({ tag, className, fontScale }) => (
        <li
          key={tag}
          className={cn("inline-flex font-bold leading-none", className, "whitespace-nowrap")}
          style={{
            fontSize: `calc(${12 * fontScale}px * var(--summary-tag-scale, 1))`,
          }}
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}

interface PracticeSummaryCardProps {
  summary: PracticeSummaryView;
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
    const t = useTranslations("practice.summary_view");
    const isCompact = template === "compact";
    const isLandscape = template === "landscape";
    const totalDays = summary.practiceDays ?? 0;
    const reflectionNote = featuredNote ?? "";
    const hasReflection = showReflection && Boolean(reflectionNote.trim());
    const hasTags = featuredTags.length > 0;
    const isAchievementOnly = !hasReflection && !hasTags;
    const cardReflection = truncateReflectionForCard(reflectionNote, isLandscape);
    const cohortAndOrganization = [summary.cohortName, summary.organizationName]
      .filter(Boolean)
      .join(" · ");

    const formatDate = (dateStr: string | null) => {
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
        data-practice-summary-card=""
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
                  {summary.ownerName}
                </div>
                {showDateRange && (
                  <div className="shrink-0 text-[10px] text-logo-gray">
                    {formatDate(summary.startDate)} → {formatDate(summary.endDate)}
                  </div>
                )}
                {cohortAndOrganization && <CardMetadata text={cohortAndOrganization} landscape />}
              </div>
              <h2 className="font-inter mt-6 shrink-0 text-text-dark">
                <PracticeCardTitle
                  title={summary.practiceName}
                  label={t("summary_card_achievement_prefix")}
                  landscape
                />
              </h2>
              <div className="mt-auto border-t border-black/10 pt-3">
                <HorizontalFullSvg className="h-4 w-auto shrink-0" />
              </div>
            </div>

            <div className="flex min-w-0 flex-col justify-center">
              {hasReflection ? (
                <blockquote className="relative mt-6 flex min-h-0 max-h-[8.125rem] flex-1 border-l-2 border-logo-cyan pl-4 pr-20">
                  <span
                    aria-hidden="true"
                    className="absolute -left-1 -top-5 text-5xl font-bold leading-none text-logo-cyan/30"
                  >
                    “
                  </span>
                  <CardNoteExcerpt text={cardReflection} landscape />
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
                {summary.ownerName}
              </div>
              {showDateRange && (
                <div className="shrink-0 text-[9px] text-logo-gray">
                  {formatDate(summary.startDate)} → {formatDate(summary.endDate)}
                </div>
              )}
              {cohortAndOrganization && <CardMetadata text={cohortAndOrganization} />}
            </div>
            <h2
              className={cn(
                "font-inter mt-3 shrink-0 leading-tight text-text-dark",
                isCompact ? "mb-1" : "mb-2"
              )}
            >
              <PracticeCardTitle
                title={summary.practiceName}
                label={t("summary_card_achievement_prefix")}
                basic={isAchievementOnly}
              />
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
                <CardNoteExcerpt text={cardReflection} />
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
