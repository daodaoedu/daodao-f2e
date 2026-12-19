"use client";

import { Button } from "@daodao/ui/components/button";
import { Input } from "@daodao/ui/components/input";
import { Textarea } from "@daodao/ui/components/textarea";
import { Pencil, Plus } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";
import { type IService, readServiceDraft } from "./service-draft";
import styles from "./services.module.css";

export type { IService } from "./service-draft";

interface ServicesProps {
  items: IService[];
  english: boolean;
  retry?: IService[] | null;
  setRetry?: (draft: IService[] | null) => void;
  onSave?: (items: IService[]) => Promise<IService[]>;
}

export function Services({ items, english, retry, setRetry, onSave }: ServicesProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const nextId = useRef(0);
  const [rows, setRows] = useState<(IService & { id: number })[]>([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const editLabel = english ? "Edit services" : "編輯服務";
  const addLabel = english ? "Add service" : "新增服務";
  const action = items.length ? editLabel : addLabel;

  function openEditor() {
    const initial = retry ?? (items.length ? items : [{ name: "", description: "" }]);
    setRows(initial.map((item) => ({ ...item, id: nextId.current++ })));
    const unsaved = english ? "Unsaved changes" : "上次變更尚未儲存";
    setError(retry ? unsaved : "");
    dialog.current?.showModal();
    requestAnimationFrame(() => dialog.current?.querySelector("input")?.focus());
  }

  function addRow() {
    const row = { name: "", description: "", id: nextId.current++ };
    setRows((current) => [...current, row]);
    requestAnimationFrame(() =>
      dialog.current?.querySelector<HTMLInputElement>("fieldset:last-of-type input")?.focus()
    );
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!onSave || saving) return;
    const draft = readServiceDraft(new FormData(event.currentTarget));
    if (!draft) {
      setError(
        english
          ? "Enter a name and description for each service."
          : "請填寫每項服務的名稱及簡短說明。"
      );
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(draft);
      setRetry?.(null);
      dialog.current?.close();
    } catch {
      setRetry?.(draft);
      setError(
        english
          ? "Could not save. Your changes are still here. Please try again."
          : "儲存失敗，已保留編輯內容，請再試一次。"
      );
    } finally {
      setSaving(false);
    }
  }

  if (!onSave && !items.length) return null;
  return (
    <>
      <div className={styles.heading}>
        <h2>{english ? "My services" : "我的服務"}</h2>
        {onSave && (
          <Button
            variant="ghost"
            className={styles.control}
            type="button"
            onClick={openEditor}
            aria-label={action}
            title={action}
          >
            {items.length ? (
              <Pencil aria-hidden size={18} />
            ) : (
              <>
                <Plus aria-hidden size={18} />
                {addLabel}
              </>
            )}
          </Button>
        )}
      </div>
      {items.map(({ name, description }, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: read-only ordered rows can have duplicate titles and lack IDs
        <article key={index} className={styles.offer}>
          <h3>{name}</h3>
          <p>{description}</p>
        </article>
      ))}
      {onSave && (
        <dialog
          className={styles.editor}
          ref={dialog}
          aria-labelledby={titleId}
          onCancel={(event) => {
            if (saving) event.preventDefault();
          }}
          onClose={(event) => {
            if (!event.currentTarget.open) setRows([]);
          }}
        >
          <form onSubmit={save} aria-busy={saving}>
            <h2 id={titleId}>{action}</h2>
            {rows.map(({ id, name, description }, index) => (
              <fieldset key={id} disabled={saving}>
                <legend>
                  {english ? "Service" : "服務"} {index + 1}
                </legend>
                <label htmlFor={`${titleId}-${id}-name`}>
                  {english ? "Service name" : "服務名稱"}
                  <Input id={`${titleId}-${id}-name`} name="name" required defaultValue={name} />
                </label>
                <label htmlFor={`${titleId}-${id}-description`}>
                  {english ? "Description" : "簡短說明"}
                  <Textarea
                    id={`${titleId}-${id}-description`}
                    name="description"
                    required
                    defaultValue={description}
                  />
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  className={styles.control}
                  onClick={() => {
                    setRows((current) => current.filter((row) => row.id !== id));
                    addButton.current?.focus();
                  }}
                >
                  {english ? "Remove service" : "移除服務"}
                </Button>
              </fieldset>
            ))}
            {error && <p role="alert">{error}</p>}
            <div className={styles.actions}>
              {retry && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={saving}
                  className={styles.control}
                  onClick={() => {
                    setRetry?.(null);
                    dialog.current?.close();
                  }}
                >
                  {english ? "Discard draft" : "捨棄草稿"}
                </Button>
              )}
              <Button
                type="button"
                disabled={saving}
                variant="ghost"
                className={styles.control}
                ref={addButton}
                onClick={addRow}
              >
                {addLabel}
              </Button>
              <Button
                type="button"
                disabled={saving}
                variant="ghost"
                className={styles.control}
                onClick={() => dialog.current?.close()}
              >
                {english ? "Cancel" : "取消"}
              </Button>
              <Button type="submit" disabled={saving} className={styles.save}>
                {english ? "Save" : "儲存"}
              </Button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
