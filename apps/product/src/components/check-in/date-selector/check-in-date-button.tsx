"use client";

import { useLocale, useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { cn } from "@daodao/ui/lib/utils";
import { format, parseISO } from "date-fns";
import type { ICheckInDate, ICheckInDisplayData } from "../types";

interface ICheckInDateButtonProps {
  item: ICheckInDate;
  checkIns: Record<string, ICheckInDisplayData>;
  activeCheckInId: string;
  /** 目前打卡的日期（yyyy-MM-dd），用於同日多筆打卡時正確高亮 */
  activeDate?: string;
  showMonth?: boolean;
  onSelect: (checkInId: string) => void;
  className?: string;
}

/**
 * 根據打卡次數計算橘色填充的透明度，讓單次打卡也能清楚辨識
 * 1 次 = 28%，每多一次增加 8%，最多 100%
 */
const getCheckInOpacity = (checkInCount: number): number => {
  if (checkInCount <= 0) return 0;
  return Math.min(0.28 + (checkInCount - 1) * 0.08, 1);
};

export const CheckInDateButton = ({
  item,
  checkIns,
  activeCheckInId,
  activeDate,
  showMonth = false,
  onSelect,
  className,
}: ICheckInDateButtonProps) => {
  const t = useTranslations("check_in");
  const locale = useLocale();
  const hasCheckIn = item.hasCheckIn ?? !!checkIns[item.id];
  // 優先使用日期比對（支援同日多筆打卡切換時仍正確高亮），否則降級為 ID 比對
  const isActive =
    hasCheckIn && (activeDate ? item.date === activeDate : item.id === activeCheckInId);
  // 計算打卡次數對應的透明度
  const checkInCount = item.checkInCount ?? (hasCheckIn ? 1 : 0);
  const fillOpacity = getCheckInOpacity(checkInCount);
  const date = parseISO(item.date);

  return (
    <Button
      key={item.id}
      onClick={() => {
        if (hasCheckIn) {
          onSelect(item.id);
        }
      }}
      variant="white"
      size="icon"
      disabled={!hasCheckIn}
      className={cn(
        "relative size-11 shrink-0 overflow-hidden",
        // 所有按鈕都是白色底（避免背景透出）
        "bg-white",
        // 當前選擇：橘色邊框
        isActive && "ring-2 ring-[#FF9D00] ring-offset-0",
        // 文字顏色
        hasCheckIn ? "text-logo-cyan" : "text-logo-cyan/50",
        // 無打卡時的樣式
        !hasCheckIn && "cursor-not-allowed",
        className
      )}
      style={{
        // 有打卡時使用漸層背景實現橘色填充效果
        background: hasCheckIn
          ? `linear-gradient(to bottom, rgba(255, 157, 0, ${fillOpacity}), rgba(255, 157, 0, ${fillOpacity})), white`
          : "white",
      }}
      aria-current={isActive ? "date" : undefined}
      aria-label={
        hasCheckIn
          ? t("date_select_record", { date: item.date })
          : t("date_no_record", { date: item.date })
      }
    >
      <span className="relative z-10 flex flex-col items-center gap-0.5 text-sm font-semibold leading-none">
        {showMonth && (
          <span className="text-[9px] leading-none text-bg-dark">
            {new Intl.DateTimeFormat(locale, { month: "short" }).format(date)}
          </span>
        )}
        {format(date, "d")}
      </span>
    </Button>
  );
};
