"use client";

import { UserOutlineSvg } from "@daodao/assets";
import { useAuthContext } from "@daodao/auth";
import { useTranslations } from "@daodao/i18n";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { cn } from "@daodao/ui/lib/utils";
import {
  Archive,
  Bug,
  ExternalLink,
  HeartHandshake,
  LogOut,
  Map as MapIcon,
  Settings,
} from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { useLogoutAndRedirect } from "@/hooks/use-logout-redirect";
import { LighthouseIcon } from "./constant";
import { LanguagePillToggle } from "./language-pill-toggle";

interface MobileBottomSheetProps {
  identifier: string;
  isOpen: boolean;
  onClose: () => void;
  lighthouseHref: string | null;
  /**
   * 底部導覽列高度（px）。面板停在導覽列上方，導覽列保持可見可點：
   * 原本面板蓋住整條導覽列，最後一列「登出」剛好落在頭像與「訊息」的位置，
   * 想再點頭像關閉時會直接登出（daodao#639 TP-14）。
   */
  bottomOffset: number;
}

export function MobileBottomSheet({
  identifier,
  isOpen,
  onClose,
  lighthouseHref,
  bottomOffset,
}: MobileBottomSheetProps) {
  const t = useTranslations("app_product");
  const { user } = useAuthContext();
  const logout = useLogoutAndRedirect();
  const startY = useRef(0);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) startY.current = touch.clientY;
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const touch = e.changedTouches[0];
      if (touch && touch.clientY - startY.current > 80) onClose();
    },
    [onClose]
  );

  if (!isOpen) return null;

  const email = user?.email || "";

  const itemClass =
    "flex items-center gap-3 w-full px-5 py-3 text-[15px] text-text-dark hover:bg-[#F0F9F8] transition-colors text-left";

  return (
    <div
      className="fixed inset-x-0 top-0 z-40"
      style={{ bottom: bottomOffset }}
      role="dialog"
      aria-modal="true"
      aria-label={t("account_menu")}
    >
      <div
        className="absolute inset-0 bg-[rgba(15,48,54,0.35)]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="absolute bottom-0 left-0 right-0 max-h-[85%] overflow-y-auto bg-white rounded-t-2xl animate-[dd-sheet-in_220ms_ease-out] pb-2">
        <div
          className="flex justify-center py-3 touch-none"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="w-9 h-1 rounded-full bg-[#D9E1E0]" />
        </div>

        {email && <div className="px-5 pb-2 text-[13px] text-light-gray truncate">{email}</div>}

        <nav>
          <CustomLink href="/settings" className={itemClass} onClick={onClose}>
            <Settings className="size-[18px] shrink-0 opacity-50" />
            {t("account_settings")}
          </CustomLink>

          <div className={cn(itemClass, "cursor-default")}>
            <LanguagePillToggle />
          </div>

          <CustomLink
            href={identifier ? `/users/${identifier}` : "/auth/login"}
            className={itemClass}
            onClick={onClose}
          >
            <UserOutlineSvg className="size-[18px] shrink-0 opacity-50" />
            {t("nav_my_island")}
          </CustomLink>

          {lighthouseHref && (
            <CustomLink href={lighthouseHref} className={itemClass} onClick={onClose}>
              <LighthouseIcon className="size-[18px] shrink-0 opacity-50" />
              {t("nav_manage")}
            </CustomLink>
          )}

          <CustomLink href="/settings/follow-hub" className={itemClass} onClick={onClose}>
            <HeartHandshake className="size-[18px] shrink-0 opacity-50" />
            {t("account_follow_hub")}
          </CustomLink>

          <a
            href="https://app.daodao.so/roadmap"
            className={itemClass}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MapIcon className="size-[18px] shrink-0 opacity-50" />
            {t("account_roadmap_suggestion")}
            <ExternalLink className="size-3.5 ml-auto opacity-40" />
          </a>

          <CustomLink href="/settings/bug-report" className={itemClass} onClick={onClose}>
            <Bug className="size-[18px] shrink-0 opacity-50" />
            {t("account_bug_report")}
          </CustomLink>

          <CustomLink href="/settings/archived" className={itemClass} onClick={onClose}>
            <Archive className="size-[18px] shrink-0 opacity-50" />
            {t("account_archived")}
          </CustomLink>
        </nav>

        <div className="border-t border-[#EEF3F3] mx-3">
          <button
            type="button"
            className={itemClass}
            onClick={() => {
              onClose();
              logout();
            }}
          >
            <LogOut className="size-[18px] shrink-0 opacity-50" />
            {t("account_logout")}
          </button>
        </div>
      </div>
    </div>
  );
}
