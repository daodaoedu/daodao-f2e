"use client";

import { useTranslations } from "@daodao/i18n";
import { getStorage, StorageEnum } from "@daodao/shared";
import { Button } from "@daodao/ui/components/button";
import { Label } from "@daodao/ui/components/label";
import { toast } from "@daodao/ui/components/sonner";
import { Textarea } from "@daodao/ui/components/textarea";
import { Pencil } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { PracticeSummaryQuoteMark, QUOTE_CARD_COLORS } from "./practice-summary-quote-card";

type ReflectionFieldType = "reflection" | "nextIntent";
type ReflectionAnswersType = Partial<Record<ReflectionFieldType, string>>;

interface ReflectionAnswerFormProps {
  field: ReflectionFieldType;
  label: string;
  prompt: string;
  initialSavedValue?: string;
  onSave: (value: string) => Promise<string>;
}

const REFLECTION_SECTION_ID = "practice-reflection";
const MAX_ANSWER_LENGTH = 2000;

function ReflectionAnswerForm({
  field,
  label,
  prompt,
  initialSavedValue,
  onSave,
}: ReflectionAnswerFormProps) {
  const t = useTranslations("common");
  const id = useId();
  const [draft, setDraft] = useState<string>();
  const [savedValue, setSavedValue] = useState<string>();
  const [isEditing, setIsEditing] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const shouldMoveFocus = useRef(false);
  const isSaving = useRef(false);
  const persistedValue = savedValue ?? initialSavedValue;
  const showEditor = isEditing || !persistedValue?.trim();
  const value = draft ?? persistedValue ?? "";
  const answer = value.trim();
  const hasUnsavedAnswer = answer.length > 0 && answer !== persistedValue;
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
    if (!hasUnsavedAnswer || answer.length > MAX_ANSWER_LENGTH || isSaving.current) return;

    isSaving.current = true;
    setStatus("saving");
    try {
      const savedAnswer = await onSave(answer);
      shouldMoveFocus.current =
        document.activeElement === document.body ||
        !!formRef.current?.contains(document.activeElement);
      setSavedValue(savedAnswer);
      setDraft(undefined);
      setIsEditing(false);
      setStatus("idle");
      toast.success(t("saveSuccess"));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t("saveError"));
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
        maxLength={MAX_ANSWER_LENGTH}
        value={value}
        readOnly={status === "saving"}
        onChange={(event) => {
          setDraft(event.target.value);
          setStatus("idle");
        }}
        className="resize-y text-base"
      />
      {(hasUnsavedAnswer || isEditing) && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {hasUnsavedAnswer && (
            <Button type="submit" variant="outline" disabled={status === "saving"}>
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

export function PracticeSummaryReflectionForm() {
  const t = useTranslations("practice.summary_poc");
  const sectionRef = useRef<HTMLElement>(null);
  const [demoAnswers, setDemoAnswers] = useState<ReflectionAnswersType>({});

  useEffect(() => {
    setDemoAnswers(
      getStorage<ReflectionAnswersType>(StorageEnum.PracticeSummaryPocReflection).get() ?? {}
    );
  }, []);

  useEffect(() => {
    if (window.location.hash === `#${REFLECTION_SECTION_ID}`) {
      sectionRef.current?.focus({ preventScroll: true });
      sectionRef.current?.scrollIntoView({ block: "start" });
    }
  }, []);

  const saveAnswer = async (field: ReflectionFieldType, value: string) => {
    const storage = getStorage<ReflectionAnswersType>(StorageEnum.PracticeSummaryPocReflection);
    storage.set({ ...storage.get(), [field]: value });
    return value;
  };

  return (
    <section
      ref={sectionRef}
      id={REFLECTION_SECTION_ID}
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
          initialSavedValue={demoAnswers.reflection}
          onSave={(value) => saveAnswer("reflection", value)}
        />
        <ReflectionAnswerForm
          field="nextIntent"
          label={t("summary_intentions_next_step")}
          prompt={t("summary_intentions_next_step_prompt")}
          initialSavedValue={demoAnswers.nextIntent}
          onSave={(value) => saveAnswer("nextIntent", value)}
        />
      </div>
    </section>
  );
}
