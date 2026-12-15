"use client";

import islandIcon from "@daodao/assets/images/brand/favicon256.png";
import islandMark from "@daodao/assets/images/brand/mark-transparent-180.png";
import { useTranslations } from "@daodao/i18n";
import { usePathname, useSearchParams } from "@daodao/i18n/navigation";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { Image } from "@daodao/ui/components/image";
import { cn } from "@daodao/ui/lib/utils";
import { UserRound } from "lucide-react";
import { isLighthouseInbox } from "@/lib/inbox-workspace";
import { CURRENT_WORKSPACE_ICON_STYLE } from "./constant";

export function DaoDaoIslandMark({ size = 24, alt = "" }: { size?: number; alt?: string }) {
  return <Image src={islandMark.src} alt={alt} width={size} height={size} />;
}

export function PersonalHomeShortcut({
  className,
  showWorkspaceIcon = false,
}: {
  className?: string;
  showWorkspaceIcon?: boolean;
}) {
  const t = useTranslations("app_product");
  const tLighthouse = useTranslations("lighthouse");
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isLighthousePractice =
    pathname.startsWith("/practices/") && searchParams.get("view") === "cohort-admin";
  const isCurrent =
    showWorkspaceIcon && !isLighthousePractice && !isLighthouseInbox(pathname, searchParams);
  const label = showWorkspaceIcon ? tLighthouse("personal_home") : t("nav_home");
  return (
    <CustomLink
      href="/"
      aria-label={label}
      aria-current={isCurrent ? (pathname === "/" ? "page" : "location") : undefined}
      title={label}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-lg text-[#5A7B79] transition-colors hover:text-[#0D5B59] focus-visible:outline-2 focus-visible:outline-logo-cyan",
        isCurrent && CURRENT_WORKSPACE_ICON_STYLE,
        className
      )}
    >
      {showWorkspaceIcon ? (
        <UserRound className="size-5" aria-hidden="true" />
      ) : (
        <Image src={islandIcon.src} alt="" width={24} height={24} />
      )}
    </CustomLink>
  );
}
