"use client";

import { useTranslations } from "@daodao/i18n";
import { usePathname, useSearchParams } from "@daodao/i18n/navigation";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { cn } from "@daodao/ui/lib/utils";
import { useLighthouseNavEntry } from "@/hooks/use-lighthouse-nav-entry";
import { isLighthouseInbox } from "@/lib/inbox-workspace";
import { CURRENT_WORKSPACE_ICON_STYLE, LighthouseIcon } from "./constant";

export function LighthouseShortcut({ className }: { className?: string }) {
  const lighthouseHref = useLighthouseNavEntry();
  const t = useTranslations("app_product");
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isCurrent =
    (pathname.startsWith("/practices/") && searchParams.get("view") === "cohort-admin") ||
    isLighthouseInbox(pathname, searchParams);
  return (
    <CustomLink
      href={lighthouseHref ?? "/lighthouse"}
      aria-label={t("nav_manage")}
      aria-current={isCurrent ? "location" : undefined}
      title={t("nav_manage")}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-lg text-[#5A7B79] transition-colors hover:text-[#0D5B59] focus-visible:outline-2 focus-visible:outline-logo-cyan",
        isCurrent && CURRENT_WORKSPACE_ICON_STYLE,
        className
      )}
    >
      <LighthouseIcon className="size-5" aria-hidden="true" />
    </CustomLink>
  );
}
