"use client";

/**
 * Practice Summary Page Hooks（daodao#598）
 */

import useSWR from "swr";
import type { ApiError } from "../errors";
import {
  classifyPracticeSummaryError,
  getPracticeSummaryPage,
  type PracticeSummaryLoadErrorKind,
  type PracticeSummaryPageData,
} from "./practice-summary-page";

/**
 * 取得實踐總結頁資料的 Hook
 * @description 伺服器依登入者分流本人／訪客；錯誤保留 status 與 details.reason，
 * 由 errorKind 區分 404（不存在／私人）與 409 PRACTICE_NOT_ENDED（本人、尚未結束）
 * @param practiceId 實踐 ID
 * @param options.enabled 是否啟用（例如等待登入狀態確定）
 */
export const usePracticeSummaryPage = (
  practiceId: string | null | undefined,
  options?: { enabled?: boolean }
) => {
  const enabled = options?.enabled !== false && !!practiceId;
  const { data, error, isLoading, mutate } = useSWR<PracticeSummaryPageData, ApiError>(
    enabled ? ["practice-summary-page", practiceId] : null,
    () => getPracticeSummaryPage(practiceId as string),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    }
  );

  const errorKind: PracticeSummaryLoadErrorKind | null = error
    ? classifyPracticeSummaryError(error)
    : null;

  return {
    /** 總結頁資料 */
    data: data ?? null,
    /** 原始錯誤（ApiError，含 status） */
    error: error ?? null,
    /** 錯誤分類 */
    errorKind,
    /** 是否載入中（尚未取得任何結果） */
    isLoading: enabled && isLoading,
    /** 重新取得或就地更新快取 */
    mutate,
  };
};
