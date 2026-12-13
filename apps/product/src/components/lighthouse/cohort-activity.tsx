"use client";

import {
  getLighthouseActivityDetail,
  LIGHTHOUSE_ACTIVITY_TYPES,
  type LighthouseActivityItem,
  type LighthouseActivityQuery,
  type LighthouseActivityType,
  useLighthouseActivities,
  useLighthouseCohort,
} from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { DatePicker } from "@daodao/ui/components/date-picker";
import { Input } from "@daodao/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@daodao/ui/components/popover";
import { cn } from "@daodao/ui/lib/utils";
import { format, parseISO } from "date-fns";
import { Info, Search } from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityTypeBadge,
  DEFAULT_ACTIVITY_TIMEZONE,
  formatActivityDate,
  formatActivityTime,
} from "./cohort-activity-badge";
import {
  type ActivitySelection,
  CohortActivityDetailDialog,
} from "./cohort-activity-detail-dialog";
import { CohortErrorState } from "./cohort-error-state";
import {
  CohortFocusDetailDrawer,
  type CohortFocusDetailTarget,
} from "./cohort-focus-detail-drawer";
import { CohortMessageComposeDialog, type ICohortComposeTarget } from "./cohort-message-dialogs";
import { practiceGroupOptionLabels } from "./focus-comment-logic";

interface CohortActivityProps {
  programId: number;
  cohortId: number;
  initialCheckinId?: string;
}

const PAGE_SIZE = 50;
const ROW_GRID = "grid-cols-[minmax(120px,0.8fr)_86px_96px_116px_minmax(280px,1.6fr)]";

/**
 * 場次「動態」（FRD frd-activity-outcome-org.md §3.1）：
 * 四張統計卡與列表共用同一組篩選（期間／類型／實踐／關鍵字／只看有文字），列表依日期分段、同日由晚到早。
 * 篩選皆帶進 SWR key，切換條件時不會殘留上一組結果（FR-ACT-08）。
 */
export function CohortActivity({ programId, cohortId, initialCheckinId }: CohortActivityProps) {
  const t = useTranslations("lighthouse");
  const [range, setRange] = useState<{ from?: string; to?: string }>({});
  const [type, setType] = useState<LighthouseActivityType | "">("");
  const [practiceGroup, setPracticeGroup] = useState("");
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [hasText, setHasText] = useState(false);
  const [offset, setOffset] = useState(0);
  const [detail, setDetail] = useState<ActivitySelection | null>(
    initialCheckinId ? { type: "checkin", id: initialCheckinId } : null
  );
  const [history, setHistory] = useState<CohortFocusDetailTarget | null>(null);
  const [compose, setCompose] = useState<ICohortComposeTarget | null>(null);
  const historyRequest = useRef(0);
  const cohort = useLighthouseCohort(programId, cohortId).data?.data;
  const readOnly = !cohort || cohort.status === "archived";
  const [nameColumnWidth, setNameColumnWidth] = useState(120);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedKeyword(keyword.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [keyword]);
  // 任何篩選變動都回到第一頁
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在篩選變動時重置分頁
  useEffect(
    () => setOffset(0),
    [range.from, range.to, type, practiceGroup, debouncedKeyword, hasText]
  );

  const query: LighthouseActivityQuery = {
    ...range,
    ...(type ? { type } : {}),
    ...(practiceGroup ? { practiceGroup } : {}),
    ...(debouncedKeyword ? { q: debouncedKeyword } : {}),
    ...(hasText ? { hasText: true } : {}),
    limit: PAGE_SIZE,
    offset,
  };
  const feed = useLighthouseActivities(programId, cohortId, query);
  const data = feed.data?.data;

  // API 會把區間夾回可選範圍、反向區間自動對調（TP-ACT-02）；把正規化後的值同步回日期輸入框
  useEffect(() => {
    if (!data) return;
    setRange((current) => {
      // 預設區間（未手動設定）不回填，重設後才不會被上一筆回應的區間蓋回去
      if (current.from === undefined && current.to === undefined) return current;
      const from = current.from ?? data.range.from;
      const to = current.to ?? data.range.to;
      if (from === data.range.from && to === data.range.to) return current;
      return { from: data.range.from, to: data.range.to };
    });
  }, [data]);

  const timezone = data?.range.timezone ?? DEFAULT_ACTIVITY_TIMEZONE;
  const grouped = useMemo(() => {
    const groups: Array<{ day: string; items: LighthouseActivityItem[] }> = [];
    for (const item of data?.items ?? []) {
      const day = formatActivityDate(item.occurredAt, timezone);
      const last = groups[groups.length - 1];
      if (last && last.day === day) last.items.push(item);
      else groups.push({ day, items: [item] });
    }
    return groups;
  }, [data?.items, timezone]);

  async function openActivity(item: LighthouseActivityItem) {
    const request = ++historyRequest.current;
    setHistory(null);
    setDetail(null);
    let owner = item.member;
    let checkinId = item.type === "checkin" ? Number(item.id) : null;
    try {
      if (item.type === "comment") {
        const result = await getLighthouseActivityDetail(programId, cohortId, item.type, item.id);
        if (request !== historyRequest.current) return;
        checkinId = result.data?.data.target?.checkinId ?? null;
        if (result.error || !checkinId) {
          setDetail(item);
          return;
        }
        const checkin = await getLighthouseActivityDetail(
          programId,
          cohortId,
          "checkin",
          String(checkinId)
        );
        if (request !== historyRequest.current) return;
        if (checkin.error || !checkin.data || checkin.data.data.practice.id !== item.practice.id) {
          setDetail(item);
          return;
        }
        owner = checkin.data.data.member;
      }
      const commentId = Number(item.id);
      setHistory({
        userId: owner.userId,
        nickname: owner.nickname,
        practiceId: item.practice.id,
        practiceTitle: item.practice.title,
        defaultCheckinId: checkinId,
        selectedCommentId:
          item.type === "comment" && Number.isSafeInteger(commentId) ? commentId : undefined,
        summary: item.type === "rhythm" ? item.summary : undefined,
      });
    } catch {
      if (request === historyRequest.current) setDetail(item);
    }
  }

  const detailDialog = (
    <>
      <CohortActivityDetailDialog
        programId={programId}
        cohortId={cohortId}
        item={detail}
        timezone={timezone}
        onClose={() => setDetail(null)}
      />
      <CohortFocusDetailDrawer
        programId={programId}
        cohortId={cohortId}
        timeZone={timezone}
        target={history}
        readOnly={readOnly}
        onClose={() => setHistory(null)}
        onCompose={setCompose}
        onReplied={() => void feed.mutate()}
      />
      <CohortMessageComposeDialog
        programId={programId}
        cohortId={cohortId}
        target={compose}
        onClose={() => setCompose(null)}
        onSent={() => void feed.mutate()}
      />
    </>
  );
  if (feed.error || feed.validationError)
    return (
      <>
        <CohortErrorState
          message={t("load_failed")}
          retryLabel={t("retry")}
          onRetry={() => void feed.mutate()}
        />
        {detailDialog}
      </>
    );

  const stats = data?.stats;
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
  const min = data?.range.min;
  const max = data?.range.max;
  const total = data?.total ?? 0;
  const pageEnd = Math.min(offset + PAGE_SIZE, total);
  const activeFrom = range.from ?? data?.range.from;
  const activeTo = range.to ?? data?.range.to;

  function startNameResize(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = nameColumnWidth;
    const move = (moveEvent: PointerEvent) =>
      setNameColumnWidth(Math.max(60, startWidth + moveEvent.clientX - startX));
    const stop = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", stop);
      document.removeEventListener("pointercancel", stop);
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", stop);
    document.addEventListener("pointercancel", stop);
  }

  function resizeNameByKeyboard(delta: number) {
    setNameColumnWidth((current) => Math.max(60, current + delta));
  }

  const gridTemplateColumns = `${nameColumnWidth}px 86px 96px 116px minmax(280px, 1.6fr)`;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-5 py-8 md:px-10">
      <p className="text-sm text-[#5A7B79]">{t("activity_description")}</p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="activity-stats">
        {cards.map((card) => (
          <div
            key={card.key}
            className={cn(
              "rounded-[18px] border p-4",
              card.tone === "amber" && "border-[#F0D9B7] bg-[#FFFCF7]",
              card.tone === "mint" && "border-[#CDEBE8] bg-[#F0FBF9]",
              card.tone === "teal" && "border-[#CDEBE8] bg-white"
            )}
          >
            <p
              className={cn(
                "text-[22px] font-semibold",
                card.tone === "amber"
                  ? "text-[#A95D00]"
                  : card.tone === "mint"
                    ? "text-[#0D5B59]"
                    : "text-[#0D7773]"
              )}
              aria-live="polite"
            >
              {card.value ?? (feed.isLoading ? "…" : 0)}
            </p>
            <p
              className={cn(
                "mt-1 flex items-center gap-1 text-xs",
                card.tone === "amber" ? "text-[#9A7B52]" : "text-[#78928F]"
              )}
            >
              {card.label}
              {card.hint && (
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

      <div
        className="flex flex-wrap items-center gap-2.5 rounded-[20px] border border-[#CDEBE8] bg-white p-3.5"
        data-testid="activity-filters"
      >
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#78928F]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder={t("activity_search_placeholder")}
            aria-label={t("activity_search_placeholder")}
            className="h-[38px] rounded-full pl-9"
          />
        </div>
        <fieldset
          aria-label={t("activity_period")}
          className="flex shrink-0 items-center gap-1 rounded-full border border-[#CDEBE8] px-2.5 py-1 text-xs text-[#456B68]"
        >
          <DatePicker
            showCalendarIcon={false}
            value={activeFrom ? parseISO(activeFrom) : undefined}
            minDate={min ? parseISO(min) : undefined}
            maxDate={max ? parseISO(max) : undefined}
            aria-label={t("activity_start_label")}
            title={t("activity_start_hint")}
            onChange={(date) =>
              setRange((current) => ({
                ...current,
                from: date ? format(date, "yyyy-MM-dd") : undefined,
              }))
            }
            className="h-7 w-[124px] rounded-md border-transparent bg-transparent px-1 text-xs shadow-none"
          />
          <span aria-hidden="true">–</span>
          <DatePicker
            showCalendarIcon={false}
            value={activeTo ? parseISO(activeTo) : undefined}
            minDate={min ? parseISO(min) : undefined}
            maxDate={max ? parseISO(max) : undefined}
            aria-label={t("activity_end_label")}
            title={t("activity_end_hint")}
            onChange={(date) =>
              setRange((current) => ({
                ...current,
                to: date ? format(date, "yyyy-MM-dd") : undefined,
              }))
            }
            className="h-7 w-[124px] rounded-md border-transparent bg-transparent px-1 text-xs shadow-none"
          />
        </fieldset>
        {/* FR-016：清除手動日期，回到後端依實踐期間給的預設區間 */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-[38px] shrink-0 rounded-full border-[#CDEBE8]"
          onClick={() => setRange({})}
        >
          {t("dashboard_range_reset")}
        </Button>
        <select
          value={type}
          onChange={(event) => setType(event.target.value as LighthouseActivityType | "")}
          aria-label={t("activity_type_label")}
          className="h-[38px] shrink-0 rounded-full border border-[#CDEBE8] bg-white px-3 text-sm text-[#0D3036]"
        >
          <option value="">{t("activity_type_all")}</option>
          {LIGHTHOUSE_ACTIVITY_TYPES.map((option) => (
            <option key={option} value={option}>
              {t(`activity_type_${option}`)}
            </option>
          ))}
        </select>
        <select
          value={practiceGroup}
          onChange={(event) => setPracticeGroup(event.target.value)}
          aria-label={t("activity_practice_label")}
          className="h-[38px] w-[150px] shrink-0 rounded-full border border-[#CDEBE8] bg-white px-3 text-sm text-[#0D3036]"
        >
          <option value="">{t("activity_practice_all")}</option>
          {/* FR-027：以 practiceGroup 區分，同名選項附期間 */}
          {practiceGroupOptionLabels(data?.practices ?? []).map((option) => (
            <option key={option.key} value={option.key}>
              {option.period ? `${option.label}（${option.period}）` : option.label}
            </option>
          ))}
        </select>
        <label className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#CDEBE8] px-3 py-2 text-sm text-[#456B68]">
          <input
            type="checkbox"
            checked={hasText}
            onChange={(event) => setHasText(event.target.checked)}
            className="size-4 accent-[#16B9B3]"
          />
          {t("activity_text_only")}
        </label>
      </div>

      <section
        className="rounded-3xl border border-[#CDEBE8] bg-white"
        aria-labelledby="activity-list-title"
      >
        <div className="flex flex-wrap items-end justify-between gap-2 px-6 pt-5">
          <div>
            <h2 id="activity-list-title" className="text-lg font-semibold tracking-[-0.02em]">
              {data ? `${formatDay(data.range.from)} – ${formatDay(data.range.to)}` : t("loading")}
            </h2>
            <p className="mt-0.5 text-xs text-[#78928F]">{t("activity_range_hint")}</p>
          </div>
          <p className="text-xs text-[#5A7B79]" aria-live="polite">
            {t("activity_count", { count: total })}
          </p>
        </div>
        <div className="mt-4 overflow-x-auto rounded-b-3xl">
          <div className="min-w-[800px]">
            <div
              className={cn(
                "grid gap-3 border-b border-[#EEF6F5] bg-[#F7FCFB] px-[18px] py-2.5 text-[11px] font-medium text-[#78928F]",
                ROW_GRID
              )}
              style={{ gridTemplateColumns }}
            >
              <span className="sticky left-0 z-20 bg-[#F7FCFB] shadow-[4px_0_6px_-5px_rgba(13,48,54,0.45)]">
                {t("col_member")}
                <button
                  type="button"
                  aria-label={t("resize_column", { column: t("col_member") })}
                  className="absolute top-0 right-0 h-full w-2 touch-none cursor-col-resize border-r border-[#DDEFED] hover:border-[#16B9B3] focus-visible:outline-2 focus-visible:outline-logo-cyan"
                  onPointerDown={startNameResize}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowLeft") resizeNameByKeyboard(-10);
                    if (event.key === "ArrowRight") resizeNameByKeyboard(10);
                  }}
                />
              </span>
              <span>{t("col_time")}</span>
              <span>{t("col_type")}</span>
              <span>{t("col_practice")}</span>
              <span>{t("col_summary")}</span>
            </div>
            {feed.isLoading && !data && (
              <p className="px-[18px] py-8 text-sm text-[#78928F]">{t("loading")}</p>
            )}
            {data && data.items.length === 0 && (
              <p
                className="px-[18px] py-9 text-center text-sm text-[#78928F]"
                data-testid="activity-empty"
              >
                {t("activity_empty")}
              </p>
            )}
            {grouped.map((group) => (
              <div key={group.day}>
                <p className="px-[18px] pt-3 pb-1 text-[11px] font-medium text-[#78928F]">
                  {group.day}
                </p>
                {group.items.map((item) => (
                  <div
                    key={`${item.type}-${item.id}`}
                    className={cn(
                      "grid items-center gap-3 border-b border-[#EEF6F5] px-[18px] py-3.5 text-[13px] last:border-b-0",
                      ROW_GRID,
                      "bg-white"
                    )}
                    style={{ gridTemplateColumns }}
                  >
                    <strong className="sticky left-0 z-10 truncate bg-inherit font-bold text-[#0D3036] shadow-[4px_0_6px_-5px_rgba(13,48,54,0.45)]">
                      {item.member.nickname ?? t("learner")}
                    </strong>
                    <span className="font-mono text-[#78928F]">
                      {formatActivityTime(item.occurredAt, timezone)}
                    </span>
                    <span>
                      <ActivityTypeBadge item={item} />
                    </span>
                    <span className="truncate text-[#0D5B59]">{item.practice.title}</span>
                    <button
                      type="button"
                      className="truncate rounded-lg px-2 py-1 text-left text-[#0D3036] hover:bg-[#F0FBF9] hover:text-[#0D5B59] focus-visible:outline-2 focus-visible:outline-logo-cyan"
                      title={t("activity_open_detail")}
                      onClick={() => void openActivity(item)}
                    >
                      {item.summary}
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-[#EEF6F5] px-6 py-3 text-xs text-[#5A7B79]">
            <span>{t("activity_page_range", { from: offset + 1, to: pageEnd, total })}</span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full border-[#CDEBE8]"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              >
                {t("activity_prev_page")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full border-[#CDEBE8]"
                disabled={pageEnd >= total}
                onClick={() => setOffset(offset + PAGE_SIZE)}
              >
                {t("activity_next_page")}
              </Button>
            </div>
          </div>
        )}
      </section>

      {detailDialog}
    </div>
  );
}

function formatDay(value: string): string {
  return value.replace(/-/g, "/");
}
