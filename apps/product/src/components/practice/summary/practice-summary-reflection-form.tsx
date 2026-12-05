"use client";

import { isApiError } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { Label } from "@daodao/ui/components/label";
import { toast } from "@daodao/ui/components/sonner";
import { Textarea } from "@daodao/ui/components/textarea";
import { Pencil } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useServerErrorMessage } from "@/lib/server-error/use-server-error-message";
import {
  getReflectionAnswerError,
  PRACTICE_REFLECTION_SECTION_ID,
  REFLECTION_MAX_LENGTH,
} from "@/utils/practice-summary";
import { PracticeSummaryQuoteMark, QUOTE_CARD_COLORS } from "./practice-summary-quote-card";

type ReflectionFieldType = "reflection" | "nextIntent";

interface ReflectionAnswerFormProps {
  field: ReflectionFieldType;
  label: string;
  prompt: string;
  /** 伺服器上已儲存的答案（沒有則為空白，不從打卡帶入） */
  savedValue: string | null;
  /** 送出答案；成功回傳伺服器儲存後的內容，失敗丟出錯誤 */
  onSave: (value: string) => Promise<string>;
}

function ReflectionAnswerForm({
  field,
  label,
  prompt,
  savedValue,
  onSave,
}: ReflectionAnswerFormProps) {
  const t = useTranslations("common");
  const summaryT = useTranslations("practice.summary_view");
  const { errorMessage } = useServerErrorMessage();
  const id = useId();
  const [draft, setDraft] = useState<string>();
  const [persistedValue, setPersistedValue] = useState<string | null>(savedValue);
  const [isEditing, setIsEditing] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const shouldMoveFocus = useRef(false);
  const isSaving = useRef(false);
  const showEditor = isEditing || !persistedValue?.trim();
  const value = draft ?? persistedValue ?? "";
  const answer = value.trim();
  const validationError = getReflectionAnswerError(value);
  const hasUnsavedAnswer = validationError !== "empty" && answer !== persistedValue;
  const cardColor = field === "reflection" ? QUOTE_CARD_COLORS[0] : QUOTE_CARD_COLORS[1];
  const cardClassName = `min-h-32 min-w-0 rounded-2xl p-5 text-text-dark ${cardColor}`;

  useEffect(() => {
    if (!shouldMoveFocus.current) return;
    shouldMoveFocus.current = false;
    const target = showEditor ? textareaRef.current : editButtonRef.current;
    target?.focus();
  }, [showEditor]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasUnsavedAnswer || validationError || isSaving.current) return;

    isSaving.current = true;
    setStatus("saving");
    try {
      const savedAnswer = await onSave(answer);
      shouldMoveFocus.current =
        document.activeElement === document.body ||
        !!formRef.current?.contains(document.activeElement);
      setPersistedValue(savedAnswer);
      setDraft(undefined);
      setIsEditing(false);
      setStatus("idle");
      toast.success(t("saveSuccess"));
    } catch (saveError) {
      console.error(`Failed to save practice ${field}:`, saveError);
      setError(
        errorMessage(saveError, t("saveError"), {
          status: isApiError(saveError) ? saveError.status : undefined,
        })
      );
      setStatus("error");
    } finally {
      isSaving.current = false;
    }
  };

  if (!showEditor) {
    return (
      <section aria-labelledby={`${id}-heading`} className={`relative ${cardClassName}`}>
        <PracticeSummaryQuoteMark />
        <h3 id={`${id}-heading`} className="mb-2 text-base font-bold">
          {label}
        </h3>
        <Button
          ref={editButtonRef}
          id={`${id}-edit`}
          aria-labelledby={`${id}-edit ${id}-heading`}
          title={t("edit")}
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-3 top-3 size-8"
          onClick={() => {
            shouldMoveFocus.current = true;
            setIsEditing(true);
          }}
        >
          <Pencil className="size-4" aria-hidden="true" />
          <span className="sr-only">{t("edit")}</span>
        </Button>
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{persistedValue}</p>
      </section>
    );
  }

  return (
    <form
      ref={formRef}
      method="post"
      aria-labelledby={`${id}-label`}
      aria-busy={status === "saving"}
      onSubmit={handleSubmit}
      className={cardClassName}
    >
      <PracticeSummaryQuoteMark />
      <Label id={`${id}-label`} htmlFor={id} className="mb-2 block text-base font-bold">
        {label}
      </Label>
      <p id={`${id}-prompt`} className="mb-2 text-sm">
        {prompt}
      </p>
      <Textarea
        ref={textareaRef}
        id={id}
        name={field}
        aria-describedby={`${id}-prompt`}
        rows={4}
        maxLength={REFLECTION_MAX_LENGTH}
        value={value}
        readOnly={status === "saving"}
        onChange={(event) => {
          setDraft(event.target.value);
          if (status === "error") setStatus("idle");
        }}
        className="resize-y text-base"
      />
      {(hasUnsavedAnswer || isEditing) && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {hasUnsavedAnswer && (
            <Button
              type="submit"
              variant="outline"
              disabled={status === "saving" || validationError !== null}
            >
              {status === "saving" ? t("saving") : t("save")}
            </Button>
          )}
          {isEditing && (
            <Button
              type="button"
              variant="ghost"
              disabled={status === "saving"}
              onClick={() => {
                shouldMoveFocus.current = true;
                setDraft(undefined);
                setStatus("idle");
                setIsEditing(false);
              }}
            >
              {t("cancel")}
            </Button>
          )}
          {validationError === "tooLong" && (
            <span role="alert" className="rounded-md bg-white px-2 py-1 text-sm text-red">
              {summaryT("summary_intentions_too_long")}
            </span>
          )}
          {status === "error" && (
            <span role="alert" className="rounded-md bg-white px-2 py-1 text-sm text-red">
              {error}
            </span>
          )}
        </div>
      )}
    </form>
  );
}

interface PracticeSummaryReflectionFormProps {
  /** 已儲存的「這段期間的收穫」 */
  reflection: string | null;
  /** 已儲存的「接下來想嘗試」 */
  nextIntent: string | null;
  onSaveReflection: (value: string) => Promise<string>;
  onSaveNextIntent: (value: string) => Promise<string>;
  /** 從結束信「寫下我的回顧」進入時，載入後捲到並聚焦這一區 */
  focusOnMount?: boolean;
}

/**
 * 實踐回顧：兩題只有本人看得到、分開儲存
 */
export function PracticeSummaryReflectionForm({
  reflection,
  nextIntent,
  onSaveReflection,
  onSaveNextIntent,
  focusOnMount = false,
}: PracticeSummaryReflectionFormProps) {
  const t = useTranslations("practice.summary_view");
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (focusOnMount || window.location.hash === `#${PRACTICE_REFLECTION_SECTION_ID}`) {
      sectionRef.current?.focus({ preventScroll: true });
      sectionRef.current?.scrollIntoView({ block: "start" });
    }
  }, [focusOnMount]);

  return (
    <section
      ref={sectionRef}
      id={PRACTICE_REFLECTION_SECTION_ID}
      tabIndex={-1}
      aria-labelledby="practice-reflection-heading"
      className="mb-6 scroll-mt-20 rounded-2xl border border-black/5 bg-white p-6 text-text-dark sm:p-8"
    >
      <h2 id="practice-reflection-heading" className="text-lg font-bold text-text-dark">
        {t("summary_intentions_title")}
      </h2>
      <p className="mb-5 mt-1 text-sm text-logo-gray">{t("summary_intentions_private")}</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <ReflectionAnswerForm
          field="reflection"
          label={t("summary_intentions_takeaway")}
          prompt={t("summary_intentions_takeaway_prompt")}
          savedValue={reflection}
          onSave={onSaveReflection}
        />
        <ReflectionAnswerForm
          field="nextIntent"
          label={t("summary_intentions_next_step")}
          prompt={t("summary_intentions_next_step_prompt")}
          savedValue={nextIntent}
          onSave={onSaveNextIntent}
        />
      </div>
    </section>
  );
}
