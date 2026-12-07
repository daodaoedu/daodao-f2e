import { useTranslations } from "@daodao/i18n";
import { useMemo } from "react";
import { CheckInStatus, type CheckInStatusType } from "@/constants/check-in-status";
import { isPracticeEnded } from "@/utils/practice-period";
import type { ICheckInStatusOptions } from "../../types";

/**
 * 判斷實踐是否已到期
 * @param endDate 結束日期 (YYYY-MM-DD 格式)
 * @param practiceStatus 實踐狀態
 * @param today 判斷用的日曆日；場次實踐傳場次當地日（daodao#613）
 * @returns 是否已到期
 */
const checkIsExpired = (
  endDate: string | null | undefined,
  practiceStatus: string | undefined,
  today: Date
): boolean => {
  // 如果狀態是 completed，則視為已到期
  if (practiceStatus === "completed") return true;

  // 結束日當天整天都可打卡；以當地日曆日判斷，負時差時區不提早一天到期（daodao#277）
  return isPracticeEnded(endDate, today);
};

/**
 * Hook 用於檢查打卡狀態
 */
export const useCheckInStatus = (options: ICheckInStatusOptions) => {
  const { practiceStatus, endDate, today } = options;
  // 以日曆日為 memo key，避免呼叫端每次傳入新的 Date 物件就重算
  const todayKey = today ? today.toDateString() : null;
  const t = useTranslations("check_in");

  return useMemo(() => {
    // 檢查實踐是否已完成（包含封存）
    const isPracticeCompleted = practiceStatus === "completed" || practiceStatus === "archived";

    // 檢查實踐是否已到期（可觀看總結）
    const isExpired = checkIsExpired(
      endDate,
      practiceStatus,
      todayKey ? new Date(todayKey) : new Date()
    );

    // 不限制打卡冷卻時間
    const isCheckInLocked = false;

    // 決定最終狀態（優先級：已到期可觀看總結 > 已封存 > 冷卻中 > 可打卡）
    const getStatus = (): CheckInStatusType => {
      // 已到期且非封存狀態 -> 可觀看總結
      if (isExpired && practiceStatus !== "archived") {
        return CheckInStatus.viewSummary;
      }
      // 已封存 -> 實踐已完成（不可操作）
      if (practiceStatus === "archived") {
        return CheckInStatus.practiceCompleted;
      }
      if (isCheckInLocked) return CheckInStatus.alreadyCheckedIn;
      return CheckInStatus.available;
    };
    const status = getStatus();

    // 取得按鈕文字
    const getButtonLabel = (): string => {
      switch (status) {
        case CheckInStatus.viewSummary:
          return t("button_view_summary");
        case CheckInStatus.practiceCompleted:
          return t("button_practice_completed");
        case CheckInStatus.alreadyCheckedIn:
          return t("button_already_checked_in");
        case CheckInStatus.available:
          return t("button_check_in");
        default:
          return t("button_check_in");
      }
    };

    // 是否可以點擊打卡（不包含觀看總結）
    const canCheckIn = status === CheckInStatus.available;

    // 是否可以點擊按鈕（包含打卡和觀看總結）
    const canClick = status === CheckInStatus.available || status === CheckInStatus.viewSummary;

    return {
      status,
      isPracticeCompleted,
      isExpired,
      isCheckInLocked,
      canCheckIn,
      canClick,
      getButtonLabel,
    };
  }, [practiceStatus, endDate, todayKey, t]);
};
