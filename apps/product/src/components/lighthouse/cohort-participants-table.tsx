"use client";

import {
  type LighthouseParticipantsSort,
  type LighthousePracticeGroup,
  useLighthouseParticipantCheckins,
  useLighthouseParticipants,
} from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { useRouter } from "@daodao/i18n/navigation";
import { Button } from "@daodao/ui/components/button";
import { DatePicker } from "@daodao/ui/components/date-picker";
import { Input } from "@daodao/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@daodao/ui/components/select";
import { cn } from "@daodao/ui/lib/utils";
import { format, parseISO } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { LIGHTHOUSE_COHORT_ENTRY } from "@/constants/lighthouse-cohort-entry";
import {
  type ILighthouseDashboardReturnFilters,
  LIGHTHOUSE_DASHBOARD_RETURN_KEY,
  LIGHTHOUSE_DASHBOARD_RETURN_VALUE,
  LIGHTHOUSE_PARTICIPANTS_HEADING,
} from "@/lib/lighthouse-dashboard-return";
import { CohortCheckinDrawer } from "./cohort-checkin-drawer";
import { formatDateOnly, practiceGroupOptionLabels } from "./focus-comment-logic";
import { useLighthouseOrganization } from "./lighthouse-organization-context";

interface CohortParticipantsTableProps {
  programId: number;
  cohortId: number;
  practices: LighthousePracticeGroup[];
  defaultRange: { from: string; to: string };
  /** 儀表板頂部套用的日期範圍（使用者改了範圍時，表格未另設就跟著用） */
  appliedRange?: { from?: string; to?: string };
  /** 儀表板頂部的實踐 chip 同步套用（FR-DB-01／FR-027） */
  practiceGroup?: string;
  restoredFilters?: ILighthouseDashboardReturnFilters["table"];
  onOpenPractice: (filters: ILighthouseDashboardReturnFilters["table"]) => void;
}

type ColumnKey =
  | "nickname"
  | "email"
  | "practice"
  | "firstCheckinDate"
  | "checkinCount"
  | "receivedCommentCount"
  | "publishedCommentCount"
  | "reactionCount";
type Column = { key: ColumnKey; labelKey: string; sort?: LighthouseParticipantsSort };

/** FR-DB-09：欄位與預設欄寬，最小 60px；FR-018 首次打卡日、FR-013 收到／發表留言 */
const COLUMNS: Column[] = [
  { key: "nickname", labelKey: "col_participant", sort: "nickname" },
  { key: "email", labelKey: "col_email" },
  { key: "practice", labelKey: "col_practice" },
  { key: "firstCheckinDate", labelKey: "col_first_checkin", sort: "firstCheckinDate" },
  { key: "checkinCount", labelKey: "col_checkins", sort: "checkinCount" },
  { key: "receivedCommentCount", labelKey: "col_comments", sort: "receivedCommentCount" },
  {
    key: "publishedCommentCount",
    labelKey: "col_published_comments",
    sort: "publishedCommentCount",
  },
  { key: "reactionCount", labelKey: "col_reactions", sort: "reactionCount" },
];
const DEFAULT_WIDTHS: Record<ColumnKey, number> = {
  nickname: 120,
  email: 210,
  practice: 210,
  firstCheckinDate: 110,
  checkinCount: 90,
  receivedCommentCount: 80,
  publishedCommentCount: 80,
  reactionCount: 70,
};
const MIN_WIDTH = 60;
const ALL = "__all__";
type CheckinDrawerPerson = {
  userId: number;
  nickname: string | null;
  practiceId: number;
  practiceTitle: string;
};

export function CohortParticipantsTable({
  programId,
  cohortId,
  practices,
  defaultRange,
  appliedRange,
  practiceGroup,
  restoredFilters,
  onOpenPractice,
}: CohortParticipantsTableProps) {
  const t = useTranslations("lighthouse");
  const router = useRouter();
  const { cohortFromOverview } = useLighthouseOrganization();
  const [searchInput, setSearchInput] = useState(restoredFilters?.searchInput ?? "");
  const [search, setSearch] = useState(restoredFilters?.searchInput.trim() ?? "");
  const [practice, setPractice] = useState(restoredFilters?.practice ?? practiceGroup ?? ALL);
  const [from, setFrom] = useState(restoredFilters?.from ?? "");
  const [to, setTo] = useState(restoredFilters?.to ?? "");
  const [sort, setSort] = useState<LighthouseParticipantsSort>(restoredFilters?.sort ?? "nickname");
  const [order, setOrder] = useState<"asc" | "desc">(restoredFilters?.order ?? "asc");
  const [widths, setWidths] = useState(DEFAULT_WIDTHS);
  const [checkinPerson, setCheckinPerson] = useState<CheckinDrawerPerson | null>(null);

  const [opening, setOpening] = useState<{
    userId: number;
    practiceId: number;
    members: string;
    memberIndex: number;
  } | null>(null);
  const [openFailed, setOpenFailed] = useState(false);
  const previousPracticeTitle = useRef(practiceGroup);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (previousPracticeTitle.current === practiceGroup) return;
    previousPracticeTitle.current = practiceGroup;
    setPractice(practiceGroup ?? ALL);
  }, [practiceGroup]);
  useEffect(() => {
    if (window.location.hash === "#" + LIGHTHOUSE_PARTICIPANTS_HEADING) {
      headingRef.current?.scrollIntoView();
    }
  }, []);
  // 搜尋輸入 300ms 後才打 API
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const query = useLighthouseParticipants(programId, cohortId, {
    search: search || undefined,
    practiceGroup: practice === ALL ? undefined : practice,
    from: from || appliedRange?.from || undefined,
    to: to || appliedRange?.to || undefined,
    sort,
    order,
  });
  const data = query.data?.data;

  const practiceLookup = useLighthouseParticipantCheckins(
    programId,
    cohortId,
    opening?.userId,
    opening?.practiceId
  );
  const externalPracticeId = practiceLookup.data?.data.practice.externalId;
  const hasLookupError = Boolean(practiceLookup.error || practiceLookup.validationError);
  const lookupCompleted = Boolean(practiceLookup.data);

  useEffect(() => {
    if (!opening) return;
    if (externalPracticeId) {
      const params = new URLSearchParams({
        view: "cohort-admin",
        programId: String(programId),
        cohortId: String(cohortId),
        members: opening.members,
        memberIndex: String(opening.memberIndex),
        [LIGHTHOUSE_DASHBOARD_RETURN_KEY]: LIGHTHOUSE_DASHBOARD_RETURN_VALUE,
      });
      if (cohortFromOverview) {
        params.set(LIGHTHOUSE_COHORT_ENTRY.queryKey, LIGHTHOUSE_COHORT_ENTRY.overview);
      }
      setOpening(null);
      router.push(`/practices/${externalPracticeId}?${params.toString()}`);
    } else if (hasLookupError || lookupCompleted) {
      setOpenFailed(true);
      setOpening(null);
    }
  }, [
    opening,
    externalPracticeId,
    programId,
    cohortId,
    cohortFromOverview,
    hasLookupError,
    lookupCompleted,
    router,
  ]);

  function toggleSort(column: LighthouseParticipantsSort) {
    if (sort === column) setOrder((current) => (current === "asc" ? "desc" : "asc"));
    else {
      setSort(column);
      setOrder("asc");
    }
  }
  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setPractice(practiceGroup ?? ALL);
    setFrom("");
    setTo("");
  }
  /** 欄寬拖曳（TP-DB-07）：從標頭右緣拖曳，最小 60px */
  function startResize(key: ColumnKey, event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = widths[key];
    const move = (moveEvent: MouseEvent) =>
      setWidths((current) => ({
        ...current,
        [key]: Math.max(MIN_WIDTH, startWidth + moveEvent.clientX - startX),
      }));
    const stop = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", stop);
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", stop);
  }
  function resizeByKeyboard(key: ColumnKey, delta: number) {
    setWidths((current) => ({ ...current, [key]: Math.max(MIN_WIDTH, current[key] + delta) }));
  }

  return (
    <section
      className="mt-5 rounded-3xl border border-[#CDEBE8] bg-white p-6"
      aria-labelledby="dashboard-participants-title"
    >
      <h2 ref={headingRef} id={LIGHTHOUSE_PARTICIPANTS_HEADING} className="text-lg font-semibold">
        {t("dashboard_participants")}
      </h2>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label={t("participants_search")}
          placeholder={t("participants_search")}
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          className="h-9 w-[240px] text-sm"
        />
        <Select value={practice} onValueChange={setPractice}>
          <SelectTrigger className="h-9 w-[160px] text-sm" aria-label={t("col_practice")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("dashboard_all_practices")}</SelectItem>
            {practiceGroupOptionLabels(practices).map((option) => (
              <SelectItem key={option.key} value={option.key}>
                {option.period ? `${option.label}（${option.period}）` : option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DatePicker
          showCalendarIcon={false}
          aria-label={t("dashboard_range_from")}
          value={parseISO(from || appliedRange?.from || defaultRange.from)}
          onChange={(date) => setFrom(date ? format(date, "yyyy-MM-dd") : "")}
          className="h-9 w-[150px] text-xs"
        />
        <span aria-hidden="true" className="text-xs">
          –
        </span>
        <DatePicker
          showCalendarIcon={false}
          aria-label={t("dashboard_range_to")}
          value={parseISO(to || appliedRange?.to || defaultRange.to)}
          onChange={(date) => setTo(date ? format(date, "yyyy-MM-dd") : "")}
          className="h-9 w-[150px] text-xs"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-[#CDEBE8]"
          onClick={clearFilters}
        >
          {t("participants_clear")}
        </Button>
        <span className="ml-auto text-xs text-[#78928F]" aria-live="polite">
          {t("participants_count", { count: data?.total ?? 0 })}
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-max min-w-full border-separate border-spacing-y-2 text-sm">
          <thead>
            <tr className="text-left text-xs text-[#78928F]">
              {COLUMNS.map((column) => {
                const isSorted = column.sort !== undefined && sort === column.sort;
                const label = t(column.labelKey as Parameters<typeof t>[0]);
                return (
                  <th
                    key={column.key}
                    scope="col"
                    className={cn(
                      "relative px-3 py-1 font-medium",
                      column.key === "nickname" &&
                        "sticky left-0 z-30 bg-white shadow-[4px_0_6px_-5px_rgba(13,48,54,0.45)]"
                    )}
                    style={{ width: widths[column.key], minWidth: widths[column.key] }}
                    aria-sort={
                      isSorted ? (order === "asc" ? "ascending" : "descending") : undefined
                    }
                  >
                    {column.sort ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className={cn("h-7 px-1 text-xs font-medium", isSorted && "text-[#0D7773]")}
                        aria-label={t("sort_by", { column: label })}
                        aria-current={isSorted ? "true" : undefined}
                        onClick={() => column.sort && toggleSort(column.sort)}
                      >
                        {label}
                        <span aria-hidden="true" className="ml-1 text-[10px]">
                          {isSorted ? (order === "asc" ? "▲" : "▼") : "△▽"}
                        </span>
                      </Button>
                    ) : (
                      <span className="px-1">{label}</span>
                    )}
                    <button
                      type="button"
                      aria-label={t("resize_column", { column: label })}
                      className="absolute right-0 top-0 h-full w-2 cursor-col-resize border-r border-[#DDEFED] hover:border-[#16B9B3] focus-visible:outline-2 focus-visible:outline-logo-cyan"
                      onMouseDown={(event) => startResize(column.key, event)}
                      onKeyDown={(event) => {
                        if (event.key === "ArrowLeft") resizeByKeyboard(column.key, -10);
                        if (event.key === "ArrowRight") resizeByKeyboard(column.key, 10);
                      }}
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {data?.items.map((row, index, rows) => (
              <tr
                key={`${row.userId}-${row.practiceId}`}
                className="rounded-2xl bg-white text-[#0D3036] shadow-[0_0_0_1px_#DDEFED]"
              >
                <td className="sticky left-0 z-20 truncate rounded-l-2xl bg-white px-3 py-3 font-semibold shadow-[4px_0_6px_-5px_rgba(13,48,54,0.45)]">
                  {row.nickname ?? "—"}
                </td>
                <td className="truncate px-3 py-3 text-[#456B68]">{row.email ?? "—"}</td>
                <td className="truncate px-3 py-3">
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto max-w-full justify-start p-0 text-left text-sm font-medium text-[#0D7773] underline-offset-4"
                    title={row.practiceTitle}
                    disabled={opening !== null}
                    aria-busy={
                      opening?.userId === row.userId && opening.practiceId === row.practiceId
                    }
                    onClick={() => {
                      setOpenFailed(false);
                      onOpenPractice({ searchInput, practice, from, to, sort, order });
                      setOpening({
                        userId: row.userId,
                        practiceId: row.practiceId,
                        members: data.items
                          .map(({ userId, practiceId }) => `${userId}:${practiceId}`)
                          .join(","),
                        memberIndex: index,
                      });
                    }}
                  >
                    <span className="truncate">{row.practiceTitle}</span>
                  </Button>
                </td>
                <td className="px-3 py-3 text-[#456B68]">
                  {formatDateOnly(row.firstCheckinDate) || t("participants_not_checked_in")}
                </td>
                <td className="px-3 py-3">
                  {row.checkinCount > 0 ? (
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto px-0 text-sm font-medium text-[#0D7773]"
                      aria-label={t("open_checkin_records", {
                        name: row.nickname || t("learner"),
                      })}
                      onClick={() =>
                        setCheckinPerson({
                          userId: row.userId,
                          nickname: row.nickname,
                          practiceId: row.practiceId,
                          practiceTitle: row.practiceTitle,
                        })
                      }
                    >
                      {row.checkinCount}
                    </Button>
                  ) : (
                    row.checkinCount
                  )}
                </td>
                <td className="px-3 py-3">{row.receivedCommentCount}</td>
                {/* 發表留言以人計（FR-013）：同一人多列實踐只在第一次出現的列顯示，排序後亦然 */}
                <td className="px-3 py-3">
                  {rows.findIndex((other) => other.userId === row.userId) === index
                    ? row.publishedCommentCount
                    : ""}
                </td>
                <td className="rounded-r-2xl px-3 py-3">{row.reactionCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {openFailed && (
          <p role="alert" className="mb-2 text-sm">
            {t("load_failed")}
          </p>
        )}
        {query.isLoading && !data && (
          <p className="py-6 text-center text-sm text-[#78928F]">{t("loading")}</p>
        )}
        {data && data.items.length === 0 && (
          <p className="py-6 text-center text-sm text-[#78928F]">{t("participants_empty")}</p>
        )}
      </div>
      <CohortCheckinDrawer
        programId={programId}
        cohortId={cohortId}
        person={checkinPerson}
        onClose={() => setCheckinPerson(null)}
      />
    </section>
  );
}
