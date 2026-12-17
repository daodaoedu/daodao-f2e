"use client";

import type { LighthouseCohortType } from "@daodao/api";
import { useLocale, useTranslations } from "@daodao/i18n";
import { getPathname } from "@daodao/i18n/navigation";
import { Button } from "@daodao/ui/components/button";
import { toast } from "@daodao/ui/components/sonner";
import { Copy, Lock } from "lucide-react";
import QRCode from "qrcode";
import { type ReactNode, useEffect, useRef, useState } from "react";

type ShareableCohortType = Pick<LighthouseCohortType, "id" | "status" | "visibility" | "joinToken">;

export function resolveCohortSharePath(cohort: ShareableCohortType | undefined, locale: string) {
  if (cohort?.status === "published" && cohort.visibility === "public") {
    return {
      pathname: getPathname({ locale, href: `/activities/${cohort.id}` }),
      isEventPage: true,
    };
  }

  return {
    pathname: cohort?.joinToken ? `/cohorts/join/${cohort.joinToken}` : "",
    isEventPage: false,
  };
}

export function useCohortShareUrl(cohort: ShareableCohortType | undefined) {
  const locale = useLocale();
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const { pathname, isEventPage } = resolveCohortSharePath(cohort, locale);
  return { joinUrl: origin && pathname ? `${origin}${pathname}` : "", isEventPage };
}

type CohortShareLinkType = ReturnType<typeof useCohortShareUrl>;

export function useCopyJoinLink({ joinUrl, isEventPage }: CohortShareLinkType) {
  const t = useTranslations("lighthouse");
  return async () => {
    if (!joinUrl) return;
    await navigator.clipboard.writeText(joinUrl);
    toast.success(t(isEventPage ? "event_page_link_copied" : "join_link_copied"));
  };
}

interface JoinCodeProps {
  shareLink: CohortShareLinkType;
  /** 複製鈕已放在外層標題列時隱藏（FR-RS-02） */
  hideCopyButton?: boolean;
  actions?: ReactNode;
  inactive?: boolean;
  inactiveMessage?: ReactNode;
  inactiveMessageTitle?: string;
}

export function JoinCode({
  shareLink,
  hideCopyButton = false,
  actions,
  inactive = false,
  inactiveMessage,
  inactiveMessageTitle,
}: JoinCodeProps) {
  const t = useTranslations("lighthouse");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { joinUrl, isEventPage } = shareLink;
  const copyLink = useCopyJoinLink(shareLink);

  useEffect(() => {
    if (joinUrl && canvasRef.current) {
      void QRCode.toCanvas(canvasRef.current, joinUrl, {
        width: 132,
        margin: 1,
        color: { dark: "#0D3036", light: "#FFFFFF" },
      });
    }
  }, [joinUrl]);

  return (
    <div className="mt-3 rounded-2xl bg-[#F0FBF9] p-4">
      {inactive && inactiveMessage && (
        <p className="mb-3 rounded-xl bg-[#FFF6E8] px-3 py-2 text-xs font-medium text-[#8A5700]">
          {inactiveMessage}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative size-[132px] shrink-0">
          <canvas
            key={joinUrl}
            ref={canvasRef}
            className={`size-[132px] rounded-lg bg-white ${inactive ? "blur-[3px] opacity-60" : ""}`}
            aria-label={t(isEventPage ? "event_page_qr_code" : "join_qr_code")}
          />
          {inactive && (
            <div
              className="absolute inset-0 grid place-items-center rounded-lg bg-white/35"
              aria-hidden="true"
            >
              <Lock className="size-6 text-[#5A7B79]" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D7773]">
            {t(isEventPage ? "event_page_link" : "join_link")}
          </p>
          <p
            className={`mt-2 break-all text-xs ${
              inactive ? "select-none blur-[2px] text-[#78928F]" : "text-[#456B68]"
            }`}
          >
            {joinUrl}
          </p>
          {!hideCopyButton && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-8 rounded-full px-3 py-0 text-xs font-medium"
                onClick={copyLink}
                disabled={!joinUrl || inactive}
                title={inactive ? inactiveMessageTitle : undefined}
              >
                <Copy className="size-4" />
                {t("copy_link")}
              </Button>
              {actions}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
