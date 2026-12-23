"use client";

import { Button } from "@daodao/ui/components/button";
import { Input } from "@daodao/ui/components/input";
import { Eye, Link2, Mail, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { copyToClipboard } from "@/utils/copy-to-clipboard";
import styles from "./actions.module.css";
import { publicProfileUrl, resolveContact } from "./public-contact";

interface CopyActionProps {
  english: boolean;
  label: string;
  confirmation: string;
  email?: string;
}

function CopyAction({ english, label, confirmation, email }: CopyActionProps) {
  const [manual, setManual] = useState("");
  const [copied, setCopied] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const Icon = email ? Mail : Link2;

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  useEffect(() => {
    if (manual) {
      field.current?.focus();
      field.current?.select();
    }
  }, [manual]);

  const copy = async () => {
    const value = email ?? publicProfileUrl(window.location);
    setCopied(false);
    setManual("");
    if (await copyToClipboard(value)) setCopied(true);
    else setManual(value);
  };

  const dismiss = () => {
    setManual("");
    button.current?.focus();
  };

  return (
    <div className={styles.control}>
      <Button
        ref={button}
        size="icon"
        variant="ghost"
        className={styles.icon}
        onClick={copy}
        aria-label={label}
      >
        <Icon aria-hidden="true" size={18} />
      </Button>
      {!manual && !copied && (
        <span aria-hidden="true" className={styles.tip}>
          {label}
        </span>
      )}
      <output className={styles.feedback}>{copied && confirmation}</output>
      {manual && (
        <div className={styles.manual}>
          <label htmlFor={inputId}>
            {english ? "Copy manually" : "請手動複製"}
            <Input
              className={styles.field}
              value={manual}
              id={inputId}
              ref={field}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
              onKeyDown={(event) => {
                if (event.key === "Escape") dismiss();
              }}
            />
          </label>
          <Button
            size="icon"
            variant="ghost"
            className={styles.icon}
            onClick={dismiss}
            aria-label={english ? "Close" : "關閉"}
          >
            <X aria-hidden="true" size={16} />
          </Button>
        </div>
      )}
    </div>
  );
}

interface OwnerActionsProps {
  english: boolean;
  onPreview: () => void;
}

export function OwnerActions({ english, onPreview }: OwnerActionsProps) {
  const preview = english ? "Preview profile as a visitor" : "以訪客身分預覽個人檔案";
  return (
    <div className={styles.actions}>
      <div className={styles.control}>
        <Button
          size="icon"
          variant="ghost"
          className={styles.icon}
          onClick={onPreview}
          aria-label={preview}
        >
          <Eye aria-hidden="true" size={18} />
        </Button>
        <span aria-hidden="true" className={styles.tip}>
          {preview}
        </span>
      </div>
      <CopyAction
        english={english}
        label={english ? "Copy profile link" : "複製個人檔案連結"}
        confirmation={english ? "Profile link copied" : "已複製個人檔案連結"}
      />
    </div>
  );
}

interface ContactProps {
  english: boolean;
  owner: boolean;
  publicEmailStatus?: string | null;
  publicEmail?: string | null;
  settingsHref: string;
}

export function Contact({
  english,
  owner,
  publicEmailStatus,
  publicEmail,
  settingsHref,
}: ContactProps) {
  const contact = resolveContact(publicEmailStatus, publicEmail);
  if (contact.kind === "empty") return null;
  if (contact.kind === "available") {
    return (
      <div className={styles.contact}>
        <CopyAction
          key={contact.email}
          email={contact.email}
          english={english}
          label={english ? "Copy contact email" : "複製聯絡信箱"}
          confirmation={english ? "Contact email copied" : "已複製聯絡信箱"}
        />
      </div>
    );
  }

  const privateLabel = english ? "Email is private" : "未公開電子郵件";
  const settingsLabel = english
    ? "Email is private. Open settings to enable “Make my email public”."
    : "未公開電子郵件，點此前往設定開啟「公開我的電子郵件」";
  return (
    <div className={styles.contact}>
      <div className={styles.control}>
        {owner ? (
          <a className={styles.icon} href={settingsHref} aria-label={settingsLabel}>
            <Mail aria-hidden="true" size={18} />
          </a>
        ) : (
          <Button
            size="icon"
            variant="ghost"
            className={styles.icon}
            disabled
            aria-label={privateLabel}
          >
            <Mail aria-hidden="true" size={18} />
          </Button>
        )}
        <span aria-hidden="true" className={styles.tip}>
          {owner ? settingsLabel : privateLabel}
        </span>
      </div>
    </div>
  );
}
