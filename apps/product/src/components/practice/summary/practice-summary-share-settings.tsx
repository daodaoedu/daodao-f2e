"use client";

import type { PracticeSummaryPageCheckIn } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { Checkbox } from "@daodao/ui/components/checkbox";
import { Image } from "@daodao/ui/components/image";
import { useId, useState } from "react";
import { type PracticeSummaryNoteEntry, toggleId } from "@/utils/practice-summary";

interface PracticeSummaryShareSettingsProps {
  /** 有照片的打卡（本人版完整清單） */
  photoCheckIns: PracticeSummaryPageCheckIn[];
  /** 有文字的打卡（本人版完整清單） */
  noteEntries: PracticeSummaryNoteEntry[];
  hiddenPhotoCheckinIds: number[];
  hiddenNoteCheckinIds: number[];
  onChange: (patch: { hiddenPhotoCheckinIds?: number[]; hiddenNoteCheckinIds?: number[] }) => void;
}

const formatDate = (date: string) => date.replaceAll("-", "/");

/**
 * 本人逐筆選擇要分享的照片與打卡文字（只影響訪客預覽與公開頁）
 */
export function PracticeSummaryShareSettings({
  photoCheckIns,
  noteEntries,
  hiddenPhotoCheckinIds,
  hiddenNoteCheckinIds,
  onChange,
}: PracticeSummaryShareSettingsProps) {
  const t = useTranslations("practice.summary_view");
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const photoIds = photoCheckIns.map((checkIn) => checkIn.id);
  const noteIds = noteEntries.map((entry) => entry.checkInId);

  return (
    <section className="mb-6 rounded-2xl border border-black/5 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-text-dark">
            {t("summary_page_share_content_title")}
          </h2>
          <p className="mt-1 text-sm text-logo-gray">{t("summary_page_share_content_hint")}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? t("summary_page_share_content_close") : t("summary_page_share_content_edit")}
        </Button>
      </div>
      {isOpen && (
        <div className="mt-4 grid gap-4 border-t border-black/5 pt-4 md:grid-cols-2">
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-text-dark">{t("summary_photos_title")}</h3>
              {photoCheckIns.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() =>
                      onChange({
                        hiddenPhotoCheckinIds: hiddenPhotoCheckinIds.filter(
                          (hiddenId) => !photoIds.includes(hiddenId)
                        ),
                      })
                    }
                  >
                    {t("summary_page_share_show_all")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => onChange({ hiddenPhotoCheckinIds: photoIds })}
                  >
                    {t("summary_page_share_hide_all")}
                  </Button>
                </div>
              )}
            </div>
            {photoCheckIns.length === 0 ? (
              <p className="px-2 py-1.5 text-sm text-logo-gray">
                {t("summary_share_empty_photos")}
              </p>
            ) : (
              <ul className="max-h-48 space-y-1 overflow-y-auto">
                {photoCheckIns.map((checkIn) => {
                  const checkboxId = `${id}-photo-${checkIn.id}`;
                  return (
                    <li
                      key={checkIn.id}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-text-dark hover:bg-very-light-blue"
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={!hiddenPhotoCheckinIds.includes(checkIn.id)}
                        onCheckedChange={() =>
                          onChange({
                            hiddenPhotoCheckinIds: toggleId(hiddenPhotoCheckinIds, checkIn.id),
                          })
                        }
                      />
                      <label
                        htmlFor={checkboxId}
                        className="flex flex-1 cursor-pointer items-center gap-2"
                      >
                        <Image
                          src={checkIn.imageUrls[0] ?? ""}
                          alt=""
                          width={36}
                          height={36}
                          unoptimized
                          className="size-9 rounded-md object-cover"
                        />
                        <span>{formatDate(checkIn.checkinDate)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-text-dark">
                {t("summary_reflections_title")}
              </h3>
              {noteEntries.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() =>
                      onChange({
                        hiddenNoteCheckinIds: hiddenNoteCheckinIds.filter(
                          (hiddenId) => !noteIds.includes(hiddenId)
                        ),
                      })
                    }
                  >
                    {t("summary_page_share_show_all")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => onChange({ hiddenNoteCheckinIds: noteIds })}
                  >
                    {t("summary_page_share_hide_all")}
                  </Button>
                </div>
              )}
            </div>
            {noteEntries.length === 0 ? (
              <p className="px-2 py-1.5 text-sm text-logo-gray">
                {t("summary_share_empty_reflections")}
              </p>
            ) : (
              <ul className="max-h-48 space-y-1 overflow-y-auto">
                {noteEntries.map((entry) => {
                  const checkboxId = `${id}-note-${entry.checkInId}`;
                  return (
                    <li
                      key={entry.checkInId}
                      className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm text-text-dark hover:bg-very-light-blue"
                    >
                      <Checkbox
                        id={checkboxId}
                        className="mt-0.5"
                        checked={!hiddenNoteCheckinIds.includes(entry.checkInId)}
                        onCheckedChange={() =>
                          onChange({
                            hiddenNoteCheckinIds: toggleId(hiddenNoteCheckinIds, entry.checkInId),
                          })
                        }
                      />
                      <label htmlFor={checkboxId} className="min-w-0 flex-1 cursor-pointer">
                        <span className="mr-2 text-xs text-logo-gray">
                          {formatDate(entry.date)}
                        </span>
                        <span className="line-clamp-2 break-words">{entry.note}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
