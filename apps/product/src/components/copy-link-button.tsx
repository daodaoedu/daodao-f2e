"use client";

import { useLocale, useTranslations } from "@daodao/i18n";
import { getPathname } from "@daodao/i18n/navigation";
import { getShareAPI } from "@daodao/shared";
import { Button } from "@daodao/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@daodao/ui/components/popover";
import { toast } from "@daodao/ui/components/sonner";
import { cn } from "@daodao/ui/lib/utils";
import { Link, MoreHorizontal } from "lucide-react";
import { type ReactNode, useState } from "react";

import { copyToClipboard } from "@/utils/copy-to-clipboard";

function useCopyLink() {
  const t = useTranslations("app_product");
  const locale = useLocale();
  const [copying, setCopying] = useState(false);

  async function copyLink(href?: string) {
    setCopying(true);
    try {
      const url = href ? getPathname({ locale, href }) : window.location.pathname;
      // Never retry a denied clipboard permission through the legacy API.
      const copied =
        typeof navigator.clipboard?.writeText === "function"
          ? await getShareAPI({ url }).copyLink?.()
          : await copyToClipboard(new URL(url, window.location.origin).href);
      if (copied) toast.success(t("share_link_copy_success"));
      else toast.error(t("share_link_copy_failed"));
      return Boolean(copied);
    } catch {
      toast.error(t("share_link_copy_failed"));
      return false;
    } finally {
      setCopying(false);
    }
  }

  return { copyLink, copying, label: t("share_copy_link") };
}

interface CopyLinkButtonProps {
  href?: string;
  className?: string;
  showLabel?: boolean;
  onCopied?: () => void;
}

export function CopyLinkButton({
  href,
  className,
  showLabel = false,
  onCopied,
}: CopyLinkButtonProps) {
  const { copyLink, copying, label } = useCopyLink();

  return (
    <Button
      type="button"
      variant="ghost"
      size={showLabel ? "default" : "icon"}
      animation="none"
      className={cn(
        showLabel ? "h-11 w-full justify-start gap-3 px-4 text-sm" : "size-11 shrink-0",
        className
      )}
      aria-label={label}
      title={label}
      disabled={copying}
      onClick={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (await copyLink(href)) onCopied?.();
      }}
    >
      <Link aria-hidden="true" className="size-5" />
      {showLabel && label}
    </Button>
  );
}

export function CopyLinkCardMenu({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children?: ReactNode;
}) {
  const t = useTranslations("check_in");
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          animation="none"
          className={cn("size-11 shrink-0 rounded-full", className)}
          aria-label={t("more_options")}
          title={t("more_options")}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setOpen((value) => !value);
          }}
        >
          <MoreHorizontal aria-hidden="true" className="size-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={12}
        className="w-44 rounded-xl p-1"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }}
      >
        <CopyLinkButton href={href} showLabel onCopied={() => setOpen(false)} />
        {children}
      </PopoverContent>
    </Popover>
  );
}
