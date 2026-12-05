/**
 * Practice Summary Page API Service（daodao#598）
 * 實踐結束後總結頁：讀取（本人／訪客分流）、分享設定、首次觀看、兩題私人回顧
 */

import { client } from "../client";
import { ApiError, apiErrorFromBody } from "../errors";
import type { components } from "../types";

// ============================================================================
// Types
// ============================================================================

/** 總結頁資料（本人含 owner 區塊；訪客版已由伺服器移除隱藏內容與私人欄位） */
export type PracticeSummaryPageData = components["schemas"]["PracticeSummaryResponse"];
/** 總結頁打卡紀錄 */
export type PracticeSummaryPageCheckIn = components["schemas"]["PracticeSummaryCheckin"];
/** 總結頁統計 */
export type PracticeSummaryPageStats = components["schemas"]["PracticeSummaryStats"];
/** 僅本人可見的總結資料 */
export type PracticeSummaryOwnerData = components["schemas"]["PracticeSummaryOwnerData"];
/** 總結分享設定 */
export type PracticeSummarySettings = components["schemas"]["SummarySettingsResponse"];
/** 更新總結分享設定請求 */
export type PracticeSummarySettingsPatch = components["schemas"]["PatchSummarySettingsRequest"];

/** 本人開啟尚未結束實踐的總結時，伺服器回 409 與此 reason */
export const PRACTICE_NOT_ENDED_REASON = "PRACTICE_NOT_ENDED";

/**
 * 總結頁載入失敗的分類
 * - notFound：不存在、私人或尚未結束（對非本人一律 404）
 * - notEnded：本人開啟尚未結束的實踐（409 PRACTICE_NOT_ENDED）
 * - other：網路或伺服器錯誤
 */
export type PracticeSummaryLoadErrorKind = "notFound" | "notEnded" | "other";

/**
 * 把總結頁讀取錯誤分類，供頁面決定導回詳情、導去登入或顯示錯誤
 * @param error usePracticeSummaryPage 回傳的錯誤
 */
export const classifyPracticeSummaryError = (error: unknown): PracticeSummaryLoadErrorKind => {
  if (!(error instanceof ApiError)) return "other";
  if (error.status === 404) return "notFound";
  const details = (error.data as { details?: unknown } | undefined)?.details;
  const reason =
    details && typeof details === "object" && !Array.isArray(details)
      ? (details as { reason?: unknown }).reason
      : undefined;
  if (error.status === 409 && reason === PRACTICE_NOT_ENDED_REASON) return "notEnded";
  return "other";
};

// ============================================================================
// Fetchers
// ============================================================================

/**
 * 取得實踐總結頁資料
 * @param practiceId 實踐 ID
 * @throws ApiError（保留 status 與 details.reason 供頁面分流）
 */
export const getPracticeSummaryPage = async (
  practiceId: string
): Promise<PracticeSummaryPageData> => {
  const response = await client.GET("/api/v1/practices/{id}/summary", {
    params: { path: { id: practiceId } },
  });
  if (response.error || !response.data?.data) {
    throw apiErrorFromBody(response.response.status, response.error, "無法載入總結");
  }
  return response.data.data;
};

/**
 * 更新總結分享設定（公開狀態、隱藏照片／打卡文字清單，清單為整批取代）
 * @param practiceId 實踐 ID
 * @param body 要更新的設定
 */
export const updatePracticeSummarySettings = async (
  practiceId: string,
  body: PracticeSummarySettingsPatch
): Promise<PracticeSummarySettings> => {
  const response = await client.PATCH("/api/v1/practices/{id}/summary-settings", {
    params: { path: { id: practiceId } },
    body,
  });
  if (response.error || !response.data?.data) {
    throw apiErrorFromBody(response.response.status, response.error, "更新分享設定失敗");
  }
  return response.data.data;
};

/**
 * 記錄本人首次開啟總結；只有第一次（跨裝置）回 shouldCelebrate=true
 * @param practiceId 實踐 ID
 */
export const markPracticeSummaryFirstView = async (
  practiceId: string
): Promise<{ shouldCelebrate: boolean }> => {
  const response = await client.POST("/api/v1/practices/{id}/summary/first-view", {
    params: { path: { id: practiceId } },
  });
  if (response.error || !response.data?.data) {
    throw apiErrorFromBody(response.response.status, response.error, "記錄首次觀看失敗");
  }
  return response.data.data;
};

/**
 * 儲存「這段期間的收穫」（僅本人）
 * @param practiceId 實踐 ID
 * @param reflection 去除首尾空白後的內容（1–2000 字）
 * @returns 伺服器儲存後的內容
 */
export const updatePracticeReflection = async (
  practiceId: string,
  reflection: string
): Promise<string> => {
  const response = await client.PATCH("/api/v1/practices/{id}/reflection", {
    params: { path: { id: practiceId } },
    body: { reflection },
  });
  if (response.error || !response.data?.data) {
    throw apiErrorFromBody(response.response.status, response.error, "儲存失敗");
  }
  return response.data.data.reflection;
};

/**
 * 儲存「接下來想嘗試」（僅本人；不另建草稿）
 * @param practiceId 實踐 ID
 * @param nextIntent 去除首尾空白後的內容（1–2000 字）
 * @returns 伺服器儲存後的內容
 */
export const updatePracticeNextIntent = async (
  practiceId: string,
  nextIntent: string
): Promise<string> => {
  const response = await client.PATCH("/api/v1/practices/{id}/next-intent", {
    params: { path: { id: practiceId } },
    body: { nextIntent },
  });
  if (response.error || !response.data?.data) {
    throw apiErrorFromBody(response.response.status, response.error, "儲存失敗");
  }
  return response.data.data.nextIntent;
};
