"use client";

import type { LighthouseActivityFeed } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@daodao/ui/components/popover";
import { cn } from "@daodao/ui/lib/utils";
import { Info } from "lucide-react";

interface ICohortActivityStatsProps {
  stats?: LighthouseActivityFeed["stats"];
  isLoading: boolean;
  compact?: boolean;
}

export function CohortActivityStats({
  stats,
  isLoading,
  compact = false,
}: ICohortActivityStatsProps) {
  const t = useTranslations("lighthouse");
  const missingValue = compact ? "—" : 0;
  const fallbackValue = isLoading ? "…" : missingValue;
  const cards = [
    {
      key: "checkins",
      value: stats?.checkins,
      label: t("activity_stat_checkin"),
      tone: "teal" as const,
    },
    {
      key: "comments",
      value: stats?.comments,
      label: t("activity_stat_comment"),
      tone: "teal" as const,
    },
    {
      key: "rhythm",
      value: stats?.rhythm,
      label: t("activity_stat_rhythm"),
      tone: "amber" as const,
      hint: t("activity_stat_rhythm_hint"),
    },
    {
      key: "total",
      value: stats?.total,
      label: t("activity_stat_total"),
      tone: "mint" as const,
      hint: t("activity_stat_total_hint"),
    },
  ];

  return (
    <div
      className={cn(
        "grid grid-cols-2",
        compact ? "gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4" : "gap-3 md:grid-cols-4"
      )}
      data-testid="activity-stats"
    >
      {cards.map((card) => (
        <div
          key={card.key}
          className={cn(
            "min-w-0 border",
            compact ? "rounded-xl px-2.5 py-2" : "rounded-[18px] p-4",
            card.tone === "amber" && "border-[#F0D9B7] bg-[#FFFCF7]",
            card.tone === "mint" && "border-[#CDEBE8] bg-[#F0FBF9]",
            card.tone === "teal" && "border-[#CDEBE8] bg-white"
          )}
        >
          <p
            className={cn(
              "font-semibold",
              compact ? "text-lg" : "text-[22px]",
              card.tone === "amber"
                ? "text-[#A95D00]"
                : card.tone === "mint"
                  ? "text-[#0D5B59]"
                  : "text-[#0D7773]"
            )}
            aria-live="polite"
          >
            {card.value ?? fallbackValue}
          </p>
          <p
            className={cn(
              "mt-1 flex items-center gap-1 text-xs",
              card.tone === "amber" ? "text-[#9A7B52]" : "text-[#78928F]"
            )}
          >
            {card.label}
            {!compact && card.hint && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0 rounded-full text-[#0D7773] hover:bg-[#EAF7F5]"
                    aria-label={card.hint}
                  >
                    <Info className="size-3.5" aria-hidden="true" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  align="start"
                  sideOffset={6}
                  className="w-72 max-w-[calc(100vw-2rem)] rounded-lg border-[#CDEBE8] bg-[#0D3036] px-3 py-2 text-xs leading-relaxed text-white shadow-md"
                >
                  {card.hint}
                </PopoverContent>
              </Popover>
            )}
          </p>
        </div>
      ))}
    </div>
  );
}
