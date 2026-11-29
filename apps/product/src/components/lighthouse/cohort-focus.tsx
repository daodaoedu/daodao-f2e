"use client";

import { type LighthouseFocusItem, useLighthouseCohort, useLighthouseFocus } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@daodao/ui/components/popover";
import { Info, MessageCircle } from "lucide-react";
import { useState } from "react";
import { CohortErrorState } from "./cohort-error-state";
import {
  CohortFocusDetailDrawer,
  type CohortFocusDetailTarget,
} from "./cohort-focus-detail-drawer";
import { CohortMessageComposeDialog, type ICohortComposeTarget } from "./cohort-message-dialogs";
import {
  DEFAULT_LIGHTHOUSE_TIMEZONE,
  describeFocusReasons,
  type FocusReasonLineType,
  formatDateInTimeZone,
} from "./focus-comment-logic";

interface CohortFocusProps {
  programId: number;
  cohortId: number;
}

/** FR-001～005 今日焦點：參與者 × 實踐單表，焦點原因與整合打卡&留言入口 */
export function CohortFocus({ programId, cohortId }: CohortFocusProps) {
  const t = useTranslations("lighthouse");
  const [detail, setDetail] = useState<CohortFocusDetailTarget | null>(null);
  const [compose, setCompose] = useState<ICohortComposeTarget | null>(null);
  const query = useLighthouseFocus(programId, cohortId);
  // 封存場次只讀（FR-012／Q-003）：抽屜可看紀錄，但不提供撰寫入口
  const isArchived = useLighthouseCohort(programId, cohortId).data?.data.status === "archived";
  const data = query.data?.data;

  if (query.isLoading && !data)
    return <p className="px-10 py-12 text-sm text-[#5A7B79]">{t("loading")}</p>;
  if (query.error || query.validationError || !data)
    return (
      <CohortErrorState
        message={t("load_failed")}
        retryLabel={t("retry")}
        onRetry={() => void query.mutate()}
      />
    );

  const timeZone = data.timezone || DEFAULT_LIGHTHOUSE_TIMEZONE;
  const evaluatedDate = formatDateInTimeZone(data.evaluatedAt, timeZone);
  const name = (person: { nickname: string | null }) => person.nickname || t("learner");
  const reasonLabel = (line: FocusReasonLineType) => {
    switch (line.kind) {
      case "no_recent_checkin":
        return {
          label: t("focus_reason_inactive"),
          detail: t("focus_reason_inactive_detail", {
            days: t("days_count", { count: line.days }),
            date: line.lastCheckinDate,
          }),
        };
      case "first_checkin":
        return {
          label: t("focus_reason_first_checkin"),
          detail: t("focus_reason_event_detail", { date: line.date }),
        };
      case "return_after_break":
        return {
          label: t("focus_reason_return_after_break"),
          detail: t("focus_reason_event_detail", { date: line.date }),
        };
      default:
        return {
          label: t("focus_reason_month_milestone"),
          detail: t("focus_reason_event_detail", { date: line.date }),
        };
    }
  };
  const openDetail = (row: LighthouseFocusItem) =>
    setDetail({
      userId: row.userId,
      nickname: row.nickname,
      practiceId: row.practiceId,
      practiceTitle: row.practiceTitle,
      defaultCheckinId: row.defaultCheckinId,
    });

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 md:px-10">
      <section className="mt-5 rounded-3xl border border-[#CDEBE8] bg-white p-4 md:p-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <time
            dateTime={data.evaluatedAt}
            className="font-mono text-sm font-semibold text-[#0D3036]"
            data-testid="focus-evaluated-date"
          >
            {evaluatedDate}
          </time>
          <FocusCriteriaInfo
            label={t("focus_criteria_label")}
            content={`${t("focus_criteria_inactive_heading")}\n${t("focus_criteria_inactive")}\n\n${t("focus_criteria_milestone_heading")}\n${t("focus_criteria_milestone")}`}
          />
        </div>
        {!data.items.length ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[640px] w-full border-separate border-spacing-y-2 text-sm">
              <thead>
                <tr className="text-left text-xs text-[#78928F]">
                  <th
                    scope="col"
                    className="sticky left-0 z-30 bg-white px-3 py-1 font-medium shadow-[4px_0_6px_-5px_rgba(13,48,54,0.45)]"
                  >
                    {t("col_participant")}
                  </th>
                  <th scope="col" className="px-3 py-1 font-medium">
                    {t("col_practice")}
                  </th>
                  <th scope="col" className="px-3 py-1 font-medium">
                    {t("col_focus_reason")}
                  </th>
                  <th scope="col" className="px-3 py-1 font-medium">
                    {t("col_focus_comments")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr
                    key={`${row.userId}-${row.practiceId}`}
                    className="bg-white shadow-[0_0_0_1px_#DDEFED]"
                  >
                    <td className="sticky left-0 z-20 rounded-l-2xl bg-white px-3 py-3 font-semibold shadow-[4px_0_6px_-5px_rgba(13,48,54,0.45)]">
                      {name(row)}
                    </td>
                    <td className="px-3 py-3">
                      <span className="text-sm font-medium text-[#0D7773]">
                        {row.practiceTitle}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[#0D5B59]">
                      <div className="flex flex-col gap-2">
                        {describeFocusReasons(row, timeZone).map((line, index) => {
                          const reason = reasonLabel(line);
                          return (
                            <div key={`${line.kind}-${index}`} className="flex flex-col gap-0.5">
                              <span className="font-medium">{reason.label}</span>
                              <span className="font-mono text-xs text-[#456B68]">
                                {reason.detail}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </td>
                    <td className="rounded-r-2xl px-3 py-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="relative size-9 rounded-full border-[#CDEBE8] bg-[#F0FBF9] text-[#0D7773]"
                        aria-label={t("focus_detail_open_with_count", {
                          name: name(row),
                          count: row.commentCount,
                        })}
                        title={t("focus_detail_open", { name: name(row) })}
                        onClick={() => openDetail(row)}
                      >
                        <MessageCircle className="size-4" aria-hidden="true" />
                        {row.commentCount > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-1 -top-1 min-w-4 rounded-full bg-[#0D3036] px-1 text-[10px] leading-4 text-white"
                          >
                            {row.commentCount}
                          </span>
                        )}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <CohortFocusDetailDrawer
        programId={programId}
        cohortId={cohortId}
        timeZone={timeZone}
        target={detail}
        readOnly={isArchived}
        onClose={() => setDetail(null)}
        onCompose={setCompose}
      />
      <CohortMessageComposeDialog
        programId={programId}
        cohortId={cohortId}
        target={compose}
        onClose={() => setCompose(null)}
        onSent={() => void query.mutate()}
      />
    </div>
  );
}

function FocusCriteriaInfo({ label, content }: { label: string; content: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 rounded-full text-[#0D7773] hover:bg-[#EAF7F5]"
          aria-label={label}
        >
          <Info className="size-3.5" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={6}
        className="w-80 max-w-[calc(100vw-2rem)] rounded-lg border-[#CDEBE8] bg-[#0D3036] px-3 py-2 text-xs leading-relaxed whitespace-pre-line text-white shadow-md"
      >
        {content}
      </PopoverContent>
    </Popover>
  );
}

function EmptyState() {
  const t = useTranslations("lighthouse");
  return (
    <p className="rounded-2xl border border-dashed border-[#B9DCD8] px-6 py-12 text-center text-sm text-[#5A7B79]">
      {t("focus_empty")}
    </p>
  );
}
