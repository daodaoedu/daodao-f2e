"use client";

import { useLighthouseParticipantCheckinPages } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Link } from "@daodao/i18n/navigation";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@daodao/ui/components/animate-ui/components/radix/sheet";
import { Button } from "@daodao/ui/components/button";
import { formatDateOnly } from "./focus-comment-logic";

interface CohortCheckinDrawerProps {
  programId: number;
  cohortId: number;
  person: {
    userId: number;
    nickname: string | null;
    practiceId: number;
    practiceTitle: string;
  } | null;
  onClose: () => void;
}

/**
 * FR-TF-04 打卡紀錄抽屜：右側滑入、寬 min(420px, 92vw)、點遮罩關閉。
 * 打卡 API 改為分頁（FR-006），以「載入更多」取得完整歷史，不把第一頁當成全部。
 */
export function CohortCheckinDrawer({
  programId,
  cohortId,
  person,
  onClose,
}: CohortCheckinDrawerProps) {
  const t = useTranslations("lighthouse");
  const checkins = useLighthouseParticipantCheckinPages(
    programId,
    cohortId,
    person?.userId,
    person?.practiceId
  );
  const first = checkins.first;
  const latestCheckinId = checkins.items[0]?.id;
  const failed = Boolean(checkins.error || checkins.validationError);

  return (
    <Sheet open={person !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-[min(420px,92vw)] overflow-y-auto bg-white p-0">
        <SheetHeader className="items-start border-b border-[#DDEFED] px-5 pt-5 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0D7773]">
            {t("checkin_records")}
          </p>
          <SheetTitle className="text-left text-xl font-semibold text-[#0D3036]">
            {person?.nickname || t("learner")}
          </SheetTitle>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <SheetDescription className="text-xs text-[#5A7B79]">
              {first?.practice.title ?? person?.practiceTitle}
            </SheetDescription>
            {first?.practice.externalId && latestCheckinId && (
              <Link
                href={`/practices/${first.practice.externalId}/check-ins/${latestCheckinId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-8 items-center text-xs font-semibold text-[#0D7773] underline underline-offset-4 hover:text-[#0D5B59]"
              >
                {t("checkin_open_for_comment")}
              </Link>
            )}
          </div>
        </SheetHeader>
        <div className="px-5 py-4">
          {checkins.isLoading && !first && <p className="text-sm text-[#78928F]">{t("loading")}</p>}
          {first && (
            <p className="text-xs text-[#78928F]">
              {t("checkin_records_count", { count: first.total })}
            </p>
          )}
          {first && checkins.items.length === 0 && !failed && (
            <p className="mt-3 rounded-2xl border border-dashed border-[#B9DCD8] px-4 py-8 text-center text-sm text-[#5A7B79]">
              {t("checkin_records_empty")}
            </p>
          )}
          <ul className="mt-3 grid gap-3">
            {checkins.items.map((item) => (
              <li key={item.id} className="rounded-2xl border border-[#DDEFED] bg-[#F9FDFC] p-4">
                <p className="font-mono text-xs text-[#0D7773]">
                  {formatDateOnly(item.checkinDate)}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#0D3036]">
                  {item.note || t("checkin_without_note")}
                </p>
              </li>
            ))}
          </ul>
          {failed && (
            <div
              role="alert"
              className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-[#F2C9C9] px-4 py-3 text-sm text-[#A33A3A]"
            >
              <span>{t("checkin_records_load_failed")}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => void checkins.mutate()}
              >
                {t("retry")}
              </Button>
            </div>
          )}
          {checkins.hasMore && !failed && first && (
            <div className="mt-3 flex flex-col items-center gap-1">
              <p className="text-xs text-[#78928F]" aria-live="polite">
                {t("checkin_records_partial", {
                  loaded: checkins.items.length,
                  total: first.total,
                })}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full border-[#CDEBE8]"
                disabled={checkins.isLoadingMore}
                onClick={() => void checkins.loadMore()}
              >
                {checkins.isLoadingMore ? t("loading") : t("checkin_load_more")}
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
