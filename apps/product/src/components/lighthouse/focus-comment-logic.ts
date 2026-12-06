/**
 * 今日焦點／打卡與留言抽屜的純邏輯（daodao#576，FR-004～014、018、019、027）。
 * 獨立成 .ts 讓 vitest 不必解析 .tsx；元件只負責呈現。
 */
import { TZDate } from "@date-fns/tz";
import { isValid, parseISO } from "date-fns";

export const DEFAULT_LIGHTHOUSE_TIMEZONE = "Asia/Taipei";
/** 與一般留言（comment.validators.ts）同一上限與計數：trim 後的 JS 字串長度 */
export const LIGHTHOUSE_COMMENT_MAX_LENGTH = 5000;

// ---------------------------------------------------------------------------
// 日期
// ---------------------------------------------------------------------------

/** 時間點依指定時區顯示為 YYYY/MM/DD；無效值回空字串，不捏造日期 */
export function formatDateInTimeZone(value: string, timeZone: string): string {
  const parsed = parseISO(value);
  if (!isValid(parsed)) return "";
  // date-fns v3 的 format() 會把 TZDate 複製回主機時區，改讀 TZDate 自身（指定時區）的年月日
  const zoned = new TZDate(parsed.getTime(), timeZone || DEFAULT_LIGHTHOUSE_TIMEZONE);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${zoned.getFullYear()}/${pad(zoned.getMonth() + 1)}/${pad(zoned.getDate())}`;
}

/**
 * DATE 欄位（checkin_date、實踐起訖、首次打卡日）顯示為 YYYY/MM/DD。
 * 後端以 UTC 午夜序列化，取日期部分即可，不做時區換算以免跨日。
 */
export function formatDateOnly(value: string | null | undefined): string {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[1]}/${match[2]}/${match[3]}` : "";
}

// ---------------------------------------------------------------------------
// FR-002／003／004：焦點原因文案
// ---------------------------------------------------------------------------

export type FocusEventKindType = "first_checkin" | "return_after_break" | "month_milestone";

export interface IFocusItemInput {
  reason: "no_recent_checkin" | "recent_progress";
  lastCheckinDate: string;
  hoursSinceLastCheckin: number;
  events: { kind: FocusEventKindType; checkinId: number; occurredAt: string }[];
}

export type FocusReasonLineType =
  | { kind: "no_recent_checkin"; days: number; lastCheckinDate: string }
  | { kind: FocusEventKindType; date: string };

/**
 * 焦點欄的原因列：
 * - 未打卡焦點只顯示「超過 3 天未打卡」＋間隔天數與最近打卡日，不混入舊的近期進展（FR-004）
 * - 近期進展逐一列出事件，新到舊；同一打卡同一種事件只列一次
 */
export function describeFocusReasons(
  item: IFocusItemInput,
  timeZone: string
): FocusReasonLineType[] {
  if (item.reason === "no_recent_checkin") {
    return [
      {
        kind: "no_recent_checkin",
        days: Math.floor(item.hoursSinceLastCheckin / 24),
        lastCheckinDate: formatDateOnly(item.lastCheckinDate),
      },
    ];
  }
  const seen = new Set<string>();
  return [...item.events]
    .sort((a, b) => parseISO(b.occurredAt).getTime() - parseISO(a.occurredAt).getTime())
    .filter((event) => {
      const key = `${event.kind}:${event.checkinId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((event) => ({ kind: event.kind, date: formatDateInTimeZone(event.occurredAt, timeZone) }));
}

// ---------------------------------------------------------------------------
// FR-007：留言依打卡分組與排序
// ---------------------------------------------------------------------------

export interface ICommentLike {
  id: string;
  commentId: number | null;
  checkinId: number | null;
  parentId: number | null;
  sentAt: string | null;
  targetAvailable: boolean;
}

export interface ICommentThread<T extends ICommentLike> {
  comment: T;
  replies: T[];
}

export interface ICommentGroups<T extends ICommentLike> {
  /** 掛在已載入打卡卡片下的留言 */
  byCheckin: Map<number, ICommentThread<T>[]>;
  /** 沒有 checkinId 的實踐留言 */
  practice: ICommentThread<T>[];
  /** 指向的打卡尚未載入（還有下一頁）；載入更多後會自動歸位 */
  pending: ICommentThread<T>[];
  /** 指向的打卡已無法查看（targetAvailable=false，或全部載入後仍找不到）；不改成實踐留言 */
  unavailable: ICommentThread<T>[];
}

const sentAtValue = (comment: ICommentLike): number | null => {
  if (!comment.sentAt) return null;
  const time = parseISO(comment.sentAt).getTime();
  return Number.isNaN(time) ? null : time;
};

/** 新到舊；缺日期的排在有日期之後，同組內維持原本次序 */
export function sortNewestFirst<T extends ICommentLike>(comments: T[]): T[] {
  return comments
    .map((comment, index) => ({ comment, index, time: sentAtValue(comment) }))
    .sort((a, b) => {
      if (a.time === null && b.time === null) return a.index - b.index;
      if (a.time === null) return 1;
      if (b.time === null) return -1;
      return b.time - a.time || a.index - b.index;
    })
    .map((entry) => entry.comment);
}

/**
 * 依真實目標分組：回覆（parentId）掛在父留言下；父留言不在清單時當成獨立留言。
 * loadedCheckinIds 是目前抽屜已載入的打卡，hasMoreCheckins 表示還有下一頁。
 */
export function groupCommentsByCheckin<T extends ICommentLike>(
  comments: T[],
  loadedCheckinIds: ReadonlySet<number>,
  hasMoreCheckins: boolean
): ICommentGroups<T> {
  const parentIds = new Set(
    comments.map((comment) => comment.commentId).filter((id): id is number => id !== null)
  );
  const repliesByParent = new Map<number, T[]>();
  const topLevel: T[] = [];
  for (const comment of comments) {
    if (comment.parentId !== null && parentIds.has(comment.parentId)) {
      const list = repliesByParent.get(comment.parentId) ?? [];
      list.push(comment);
      repliesByParent.set(comment.parentId, list);
    } else {
      topLevel.push(comment);
    }
  }

  const groups: ICommentGroups<T> = {
    byCheckin: new Map(),
    practice: [],
    pending: [],
    unavailable: [],
  };
  for (const comment of sortNewestFirst(topLevel)) {
    const thread: ICommentThread<T> = {
      comment,
      replies: sortNewestFirst(
        comment.commentId === null ? [] : (repliesByParent.get(comment.commentId) ?? [])
      ),
    };
    if (comment.checkinId === null) {
      groups.practice.push(thread);
    } else if (!comment.targetAvailable) {
      groups.unavailable.push(thread);
    } else if (loadedCheckinIds.has(comment.checkinId)) {
      const list = groups.byCheckin.get(comment.checkinId) ?? [];
      list.push(thread);
      groups.byCheckin.set(comment.checkinId, list);
    } else if (hasMoreCheckins) {
      groups.pending.push(thread);
    } else {
      groups.unavailable.push(thread);
    }
  }
  return groups;
}

// ---------------------------------------------------------------------------
// FR-009：checkbox 單筆選取
// ---------------------------------------------------------------------------

export interface ICheckinSelectionState {
  /** 目前抽屜對象（userId × practiceId）；換人或換實踐就重設 */
  contextKey: string | null;
  selectedCheckinId: number | null;
}

export type CheckinSelectionActionType =
  | { type: "open"; contextKey: string; defaultCheckinId: number | null }
  | { type: "toggle"; checkinId: number; checked: boolean }
  | { type: "clear" }
  | { type: "close" };

export const INITIAL_CHECKIN_SELECTION: ICheckinSelectionState = {
  contextKey: null,
  selectedCheckinId: null,
};

export function checkinSelectionReducer(
  state: ICheckinSelectionState,
  action: CheckinSelectionActionType
): ICheckinSelectionState {
  switch (action.type) {
    case "open":
      // 開抽屜一律從後端預設目標開始（FR-004），不沿用上一人的選取
      return { contextKey: action.contextKey, selectedCheckinId: action.defaultCheckinId };
    case "toggle":
      if (action.checked) return { ...state, selectedCheckinId: action.checkinId };
      return state.selectedCheckinId === action.checkinId
        ? { ...state, selectedCheckinId: null }
        : state;
    case "clear":
      // 選取的打卡已無法查看時沒有可取消的勾選框，改由「取消選取」清除（TP-006）
      return { ...state, selectedCheckinId: null };
    case "close":
      return INITIAL_CHECKIN_SELECTION;
    default:
      return state;
  }
}

export type SelectedCheckinType<C> =
  | { status: "none" }
  | { status: "loaded"; checkin: C }
  /** 選取的打卡還在後面幾頁 */
  | { status: "pending" }
  /** 全部載入後仍找不到：目標不可用，不可靜默改成實踐留言（TP-006） */
  | { status: "missing" };

export function resolveSelectedCheckin<C extends { id: number }>(
  selectedCheckinId: number | null,
  loadedCheckins: C[],
  hasMoreCheckins: boolean
): SelectedCheckinType<C> {
  if (selectedCheckinId === null) return { status: "none" };
  const checkin = loadedCheckins.find((item) => item.id === selectedCheckinId);
  if (checkin) return { status: "loaded", checkin };
  return hasMoreCheckins ? { status: "pending" } : { status: "missing" };
}

// ---------------------------------------------------------------------------
// FR-010／014：送出內容與 submissionId 生命週期
// ---------------------------------------------------------------------------

/** 與一般留言服務相同：trim 後計數 */
export function countCommentLength(body: string): number {
  return body.trim().length;
}

export function canSubmitComment(body: string): boolean {
  const length = countCommentLength(body);
  return length > 0 && length <= LIGHTHOUSE_COMMENT_MAX_LENGTH;
}

export interface ISubmissionState {
  submissionId: string;
  /** 用這個 submissionId 嘗試送出過的內容與目標；null＝尚未送出 */
  attempted: { body: string; targetKey: string } | null;
}

/** 每次開啟撰寫視窗產生一個新的 submissionId */
export function openSubmission(createId: () => string): ISubmissionState {
  return { submissionId: createId(), attempted: null };
}

/**
 * 送出前決定這次要用的 submissionId：
 * - 尚未送出過，或內容／目標與上次嘗試相同 → 沿用（失敗重試讓後端回 200 重放）
 * - 內容或目標改了 → 新的邏輯提交，換新 id
 */
export function prepareSubmission(
  state: ISubmissionState,
  body: string,
  targetKey: string,
  createId: () => string
): ISubmissionState {
  const normalized = body.trim();
  const attempted = { body: normalized, targetKey };
  if (!state.attempted) return { submissionId: state.submissionId, attempted };
  if (state.attempted.body === normalized && state.attempted.targetKey === targetKey) return state;
  return { submissionId: createId(), attempted };
}

/** 送出成功或後端判定 id 已被不同內容使用（409）→ 下一次是新的邏輯提交 */
export function rotateSubmission(createId: () => string): ISubmissionState {
  return openSubmission(createId);
}

export const commentTargetKey = (practiceId: number, checkinId: number | null): string =>
  `${practiceId}:${checkinId ?? "practice"}`;

// ---------------------------------------------------------------------------
// FR-019：成果進度顯示
// ---------------------------------------------------------------------------

/** 文字沿用詳情頁 Math.round 原值（可超過 100%），進度條封頂 100% */
export function progressDisplay(progressPercentage: number): { percent: number; barWidth: number } {
  const percent = Math.round(progressPercentage);
  return { percent, barWidth: Math.min(100, Math.max(0, percent)) };
}

// ---------------------------------------------------------------------------
// FR-016／027：實踐篩選選項
// ---------------------------------------------------------------------------

export interface IPracticeGroupOption {
  key: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
}

/**
 * 篩選選項以 practiceGroup key 區分；同名的選項附上期間協助辨識，不顯示內部識別碼。
 * 同名且同期間時仍以 key 區分，標題維持一致。
 */
export function practiceGroupOptionLabels<T extends IPracticeGroupOption>(
  groups: T[]
): { key: string; label: string; period: string | null }[] {
  const titleCount = new Map<string, number>();
  for (const group of groups) titleCount.set(group.title, (titleCount.get(group.title) ?? 0) + 1);
  return groups.map((group) => {
    const period =
      (titleCount.get(group.title) ?? 0) > 1 && (group.startDate || group.endDate)
        ? `${formatDateOnly(group.startDate) || "—"}～${formatDateOnly(group.endDate) || "—"}`
        : null;
    return { key: group.key, label: group.title, period };
  });
}
