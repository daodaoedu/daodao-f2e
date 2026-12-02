"use client";

import { useTranslations } from "@daodao/i18n";
import { getStorage, StorageEnum } from "@daodao/shared";
import { Button } from "@daodao/ui/components/button";
import { Checkbox } from "@daodao/ui/components/checkbox";
import { Label } from "@daodao/ui/components/label";
import { toast } from "@daodao/ui/components/sonner";
import { Textarea } from "@daodao/ui/components/textarea";
import { Pause, Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

interface PracticeExpectedOutcomeProps {
  authorId?: string;
  value?: string;
  shared: boolean;
  isOwner: boolean;
  canEdit: boolean;
  onSave: (value: string, shared: boolean) => Promise<void>;
}

export function PracticeExpectedOutcome({
  authorId,
  value,
  shared,
  isOwner,
  canEdit,
  onSave,
}: PracticeExpectedOutcomeProps) {
  const t = useTranslations("practice");
  const common = useTranslations("common");
  const headingId = useId();
  const visibilityNoteId = useId();
  const checkboxId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [shareOverride, setShareOverride] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const saved = value?.trim() ?? "";
  const savedSharing = Boolean(saved) && shared;
  const shareDraft = shareOverride ?? savedSharing;
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const restoreEditorFocus = useRef(false);
  const questionRef = useRef<HTMLSpanElement>(null);
  const pauseButtonRef = useRef<HTMLButtonElement>(null);
  const [breathing, setBreathing] = useState<Animation | null>(null);
  const showAddButton = canEdit && !saved && draft === null;
  const editing = draft !== null;

  useEffect(() => {
    if (!editing && restoreEditorFocus.current) {
      restoreEditorFocus.current = false;
      addButtonRef.current?.focus({ preventScroll: true });
    }
  }, [editing]);

  useEffect(() => {
    const question = questionRef.current;
    if (!showAddButton || !authorId || !question || !window.IntersectionObserver) return;
    const author = authorId;
    const target = question;
    const storage = getStorage<Record<string, boolean>>(StorageEnum.PracticeExpectationHintSeen);
    if (storage.get()?.[authorId]) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const footer = document.querySelector<HTMLElement>("[data-practice-check-in-bar]");
    let observer: IntersectionObserver | undefined;
    let timer: number | undefined;
    let fade: Animation | undefined;
    const finishFade = () => {
      if (pauseButtonRef.current && document.activeElement === pauseButtonRef.current) {
        addButtonRef.current?.focus({ preventScroll: true });
      }
      setBreathing(null);
    };
    const stopFade = () => {
      fade?.cancel();
      finishFade();
    };
    function stopObserving() {
      window.clearTimeout(timer);
      observer?.disconnect();
      observer = undefined;
      footerObserver.disconnect();
      window.removeEventListener("resize", observeWhenVisible);
      document.removeEventListener("visibilitychange", observeWhenVisible);
    }
    function startReminder() {
      if (document.hidden) return;
      const rect = target.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > visibleBottom()) return;
      stopObserving();
      const seen = storage.get();
      if (seen?.[author]) return;
      storage.set({ ...seen, [author]: true });
      if (motion.matches || !storage.get()?.[author]) return;
      fade = target.animate(
        [
          { offset: 0 },
          { backgroundColor: "color-mix(in srgb, var(--color-logo-cyan) 28%, transparent)" },
          { offset: 1 },
        ],
        { duration: 2000, easing: "ease-in-out", iterations: 2 }
      );
      fade.onfinish = finishFade;
      setBreathing(fade);
      motion.addEventListener("change", stopFade);
    }
    function visibleBottom() {
      return Math.min(
        window.innerHeight,
        footer?.getBoundingClientRect().top ?? window.innerHeight
      );
    }
    function observeWhenVisible() {
      window.clearTimeout(timer);
      observer?.disconnect();
      observer = undefined;
      if (document.hidden) return;
      observer = new IntersectionObserver(
        (entries, source) => {
          if (source !== observer) return;
          window.clearTimeout(timer);
          if (entries.at(-1)?.intersectionRatio === 1) {
            timer = window.setTimeout(startReminder, 1000);
          }
        },
        { rootMargin: `0px 0px -${window.innerHeight - visibleBottom()}px 0px`, threshold: 1 }
      );
      observer.observe(target);
    }
    const footerObserver = new ResizeObserver(observeWhenVisible);
    if (footer) footerObserver.observe(footer);
    window.addEventListener("resize", observeWhenVisible);
    observeWhenVisible();
    document.addEventListener("visibilitychange", observeWhenVisible);
    return () => {
      stopObserving();
      motion.removeEventListener("change", stopFade);
      stopFade();
    };
  }, [authorId, showAddButton]);

  if ((!saved && !canEdit) || (!shared && !isOwner)) return null;

  function openEditor() {
    setDraft(saved);
    setShareOverride(null);
  }

  function closeEditor() {
    restoreEditorFocus.current = true;
    setDraft(null);
  }

  async function save() {
    if (draft === null || saving) return;
    setSaving(true);
    try {
      await onSave(draft.trim(), Boolean(draft.trim()) && shareDraft);
      closeEditor();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("operation_failed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      data-clarity-mask="true"
      className="ph-mask ph-no-capture mb-4 rounded-xl bg-white p-4 shadow-sm"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 id={headingId} className="text-xs font-semibold text-text-dark">
            {t("expected_outcome_heading")}
          </h2>
          {canEdit && saved && draft === null && (
            <Button
              ref={addButtonRef}
              size="icon"
              variant="ghost"
              className="size-8 p-0"
              aria-label={t("action_edit")}
              title={t("action_edit")}
              onClick={openEditor}
            >
              <Pencil className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
        {isOwner && showAddButton && (
          <div className="flex items-center gap-2">
            <Button
              ref={addButtonRef}
              variant="ghost"
              animation="none"
              className="h-auto min-h-10 min-w-0 max-w-[calc(100%-2.5rem)] justify-start gap-2 whitespace-normal rounded-lg px-0 text-start"
              title={t("expected_outcome_add")}
              onClick={openEditor}
            >
              <span ref={questionRef} className="text-foreground">
                {t("expected_outcome_empty_hint")}
              </span>
              <Pencil
                className="size-8 rounded-full border border-logo-cyan bg-logo-cyan/10 p-1.5 text-text-dark"
                aria-hidden="true"
              />
              <span className="sr-only">{t("expected_outcome_add")}</span>
            </Button>
            {breathing && (
              <Button
                ref={pauseButtonRef}
                size="icon"
                variant="ghost"
                className="size-8 shrink-0"
                aria-label={t("expected_outcome_stop_animation")}
                title={t("expected_outcome_stop_animation")}
                onClick={() => {
                  breathing.cancel();
                  setBreathing(null);
                  addButtonRef.current?.focus();
                }}
              >
                <Pause className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
        {canEdit && draft !== null ? (
          <>
            <Textarea
              aria-labelledby={headingId}
              aria-describedby={visibilityNoteId}
              placeholder={t("expected_outcome_prompt")}
              value={draft}
              disabled={saving}
              onChange={(event) => setDraft(event.target.value)}
              autoFocus
            />
            <p id={visibilityNoteId} className="text-xs text-muted-foreground">
              {t("expected_outcome_visibility_note")}
            </p>
            <div className="flex items-center gap-2">
              <Checkbox
                id={checkboxId}
                className="size-4 [&_svg]:size-3.5"
                checked={shareDraft}
                disabled={saving}
                onCheckedChange={(checked) => {
                  const next = checked === true;
                  setShareOverride(next === savedSharing ? null : next);
                }}
              />
              <Label htmlFor={checkboxId} className="text-xs text-muted-foreground">
                {t("expected_outcome_share")}
              </Label>
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" disabled={saving} onClick={closeEditor}>
                {common("cancel")}
              </Button>
              <Button
                size="sm"
                disabled={saving || (draft.trim() === saved && (!saved || shareDraft === shared))}
                onClick={save}
              >
                {saving ? common("saving") : common("save")}
              </Button>
            </div>
          </>
        ) : saved ? (
          <>
            <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{saved}</p>
            {!shared && (
              <p className="text-xs text-muted-foreground">{t("expected_outcome_private")}</p>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
}
