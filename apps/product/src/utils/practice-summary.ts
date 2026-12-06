import type { PracticeSummaryPageCheckIn, PracticeSummaryPageData } from "@daodao/api";

/** 「實踐回顧」區塊錨點（PE07／PE08「寫下我的回顧」連到這裡） */
export const PRACTICE_REFLECTION_SECTION_ID = "practice-reflection";
/** 結束信深連結帶的參數：載入後捲到並聚焦實踐回顧 */
export const WRITE_REFLECTION_PARAM = "writeReflection";
/** 本人的訪客預覽模式參數 */
export const SUMMARY_PREVIEW_PARAM = "preview";
/** 兩題回顧每題上限（與 daodao-server validator 一致） */
export const REFLECTION_MAX_LENGTH = 2000;

/** 總結頁畫面使用的實踐資訊（本人、預覽、訪客共用） */
export interface PracticeSummaryView {
  practiceId: string;
  practiceName: string;
  cohortName: string | null;
  organizationName: string | null;
  startDate: string | null;
  endDate: string | null;
  expectedOutcome: string | null;
  ownerName: string;
  ownerAvatar: string | null;
  checkInCount: number;
  practiceDays: number | null;
  moodCounts: Record<string, number>;
  tagFrequencies: { tag: string; count: number }[];
}

/** 「印象深刻的瞬間」與分享圖打卡選擇器使用的打卡文字 */
export interface PracticeSummaryNoteEntry {
  checkInId: number;
  date: string;
  note: string;
}

/**
 * 把總結 API 回應轉成畫面資料
 * @param data 總結頁資料
 */
export function toPracticeSummaryView(data: PracticeSummaryPageData): PracticeSummaryView {
  const { practice, stats } = data;
  return {
    practiceId: practice.id,
    practiceName: practice.title,
    cohortName: practice.cohortName,
    organizationName: practice.organizationName,
    startDate: practice.startDate,
    endDate: practice.endDate,
    expectedOutcome: practice.expectedOutcome?.trim() ? practice.expectedOutcome : null,
    ownerName: practice.owner.name,
    ownerAvatar: practice.owner.avatar,
    checkInCount: stats.checkinCount,
    practiceDays: stats.practiceDays,
    moodCounts: stats.moodCounts,
    tagFrequencies: stats.tagFrequencies,
  };
}

/**
 * 依本人的隱藏設定產生訪客看得到的打卡（與 daodao-server filterCheckinsForVisitor 相同規則）
 * - 隱藏照片 → 不含照片；隱藏文字 → 不含文字
 * - 因隱藏而沒有照片也沒有文字的打卡整筆排除（日曆當日內容也看不到）
 * @param checkIns 本人版完整打卡
 * @param hiddenPhotoIds 隱藏照片的打卡 ID
 * @param hiddenNoteIds 隱藏文字的打卡 ID
 */
export function buildVisitorCheckIns(
  checkIns: readonly PracticeSummaryPageCheckIn[],
  hiddenPhotoIds: readonly number[],
  hiddenNoteIds: readonly number[]
): PracticeSummaryPageCheckIn[] {
  const hiddenPhotos = new Set(hiddenPhotoIds);
  const hiddenNotes = new Set(hiddenNoteIds);
  const result: PracticeSummaryPageCheckIn[] = [];
  for (const checkIn of checkIns) {
    const hidePhoto = hiddenPhotos.has(checkIn.id);
    const hideNote = hiddenNotes.has(checkIn.id);
    const imageUrls = hidePhoto ? [] : checkIn.imageUrls;
    const note = hideNote ? null : checkIn.note;
    const somethingHidden =
      (hidePhoto && checkIn.imageUrls.length > 0) || (hideNote && !!checkIn.note);
    if (somethingHidden && imageUrls.length === 0 && !note) continue;
    result.push({ ...checkIn, imageUrls, note });
  }
  return result;
}

/**
 * 本人的「預覽分享頁」資料：與訪客公開頁同一份可見清單，且不含任何本人專屬欄位
 * （兩題私人回顧、隱藏清單、公開狀態都在 owner 區塊，一律移除）
 * @param data 本人版總結資料
 * @param expectedOutcomeShared 本人是否選擇分享最初的目標
 */
export function buildPreviewSummaryData(
  data: PracticeSummaryPageData,
  expectedOutcomeShared: boolean
): PracticeSummaryPageData {
  const { owner, ...rest } = data;
  return {
    ...rest,
    viewer: "visitor",
    practice: {
      ...data.practice,
      expectedOutcome: expectedOutcomeShared ? data.practice.expectedOutcome : null,
    },
    checkins: buildVisitorCheckIns(
      data.checkins,
      owner?.hiddenPhotoCheckinIds ?? [],
      owner?.hiddenNoteCheckinIds ?? []
    ),
  };
}

/**
 * 取出有文字的打卡，依日期由舊到新排序
 * @param checkIns 打卡
 */
export function getNoteEntries(
  checkIns: readonly PracticeSummaryPageCheckIn[]
): PracticeSummaryNoteEntry[] {
  return checkIns
    .filter((checkIn) => !!checkIn.note?.trim())
    .map((checkIn) => ({
      checkInId: checkIn.id,
      date: checkIn.checkinDate,
      note: checkIn.note ?? "",
    }))
    .sort(
      (first, second) => first.date.localeCompare(second.date) || first.checkInId - second.checkInId
    );
}

/**
 * 切換清單中的 ID（有則移除、無則加入）
 * @param ids 目前清單
 * @param id 要切換的 ID
 */
export function toggleId(ids: readonly number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((current) => current !== id) : [...ids, id];
}

/**
 * 檢查回顧答案：去除首尾空白後 1–2000 字
 * @param value 輸入內容
 * @returns 可送出時回 null
 */
export function getReflectionAnswerError(value: string): "empty" | "tooLong" | null {
  const answer = value.trim();
  if (answer.length === 0) return "empty";
  if (answer.length > REFLECTION_MAX_LENGTH) return "tooLong";
  return null;
}

/**
 * 登入頁的 redirect 是否為總結頁的「寫下我的回顧」目的地（PE07／PE08 未登入入口）
 * 只認站內相對路徑，避免外部網址借用回顧提示
 * @param redirect 登入頁收到的 redirect 參數
 */
export function isReflectionLoginRedirect(redirect: string | null): boolean {
  if (!redirect?.startsWith("/") || redirect.startsWith("//")) return false;
  const url = new URL(redirect, "https://daodao.invalid");
  return (
    /^(?:\/[a-zA-Z-]+)?\/practices\/[^/]+\/summary\/?$/.test(url.pathname) &&
    url.searchParams.get(WRITE_REFLECTION_PARAM) === "1"
  );
}

/**
 * 未登入開啟非公開總結時的登入網址：登入後回到同一份總結的實踐回顧區
 * @param pathname 目前路徑（含語系前綴）
 * @param search 目前查詢字串
 */
export function buildSummaryLoginPath(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  params.delete(SUMMARY_PREVIEW_PARAM);
  params.set(WRITE_REFLECTION_PARAM, "1");
  const destination = `${pathname}?${params.toString()}#${PRACTICE_REFLECTION_SECTION_ID}`;
  return `/auth/login?redirect=${encodeURIComponent(destination)}`;
}
