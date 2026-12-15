"use client";

import { ArrowLeftOutlineSvg, ArrowRightOutlineSvg } from "@daodao/assets";
import { useTranslations } from "@daodao/i18n";
import { usePathname } from "@daodao/i18n/navigation";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { cn } from "@daodao/ui/lib/utils";
import { useEffect } from "react";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { AccountMenu } from "./account-menu";
import { BreathingDot } from "./breathing-dot";
import { ChatUnreadBadge } from "./chat-unread-badge";
import { menuItems } from "./constant";
import { LighthouseShortcut } from "./lighthouse-shortcut";
import { DaoDaoIslandMark, PersonalHomeShortcut } from "./personal-home-shortcut";
import type { DesktopSidebarState, SidebarProps } from "./type";

export const DesktopSidebar = ({
  identifier,
  lighthouseHref,
  isCollapsed,
  onToggleSidebar,
}: SidebarProps & DesktopSidebarState) => {
  const pathname = usePathname();
  const t = useTranslations("app_product");

  // 讓版面跟著收合：layout 的 md:pl-[144px] 是固定值，需要貼齊導覽列的頁面（聊天室）讀這個屬性（daodao#555）
  useEffect(() => {
    const root = document.documentElement;
    if (isCollapsed) root.dataset.sidebarCollapsed = "true";
    else delete root.dataset.sidebarCollapsed;
    return () => {
      delete root.dataset.sidebarCollapsed;
    };
  }, [isCollapsed]);

  return (
    <nav
      className={cn(
        "fixed left-0 top-0 flex flex-col h-screen bg-[#F9FEFF]/70 border-r-2 border-[#C1ECFF] backdrop-blur-[15px] rounded-r-3xl z-30 transition-all duration-300 ease-in-out overflow-hidden",
        isCollapsed ? "w-[68px]" : "w-[144px]"
      )}
      style={{ paddingTop: 44, paddingBottom: 44 }}
    >
      {/* Collapse toggle */}
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          "absolute z-10 size-[30px] rounded-full bg-white hover:bg-gray-50 transition-all duration-300",
          isCollapsed ? "top-3 left-1/2 -translate-x-1/2" : "top-3 right-[10px]"
        )}
        onClick={onToggleSidebar}
        aria-label={isCollapsed ? t("sidebar_expand") : t("sidebar_collapse")}
      >
        {isCollapsed ? (
          <ArrowRightOutlineSvg className="size-[18px] text-gray-400" />
        ) : (
          <ArrowLeftOutlineSvg className="size-[18px] text-gray-400" />
        )}
      </Button>

      <div className="mb-4">
        {lighthouseHref ? (
          <div
            className={cn("flex flex-col gap-2", isCollapsed ? "items-center" : "items-start px-4")}
          >
            <DaoDaoIslandMark size={isCollapsed ? 32 : 48} alt="DaoDao" />
            <div className={cn("flex items-center justify-center", !isCollapsed && "gap-1")}>
              <PersonalHomeShortcut className="size-8" showWorkspaceIcon />
              <LighthouseShortcut href={lighthouseHref} className="size-8" />
            </div>
          </div>
        ) : (
          <div className={cn("flex items-center", isCollapsed ? "justify-center" : "px-4")}>
            <PersonalHomeShortcut className="size-8" />
          </div>
        )}
      </div>

      {/* Nav items */}
      <ul className="flex flex-col gap-[10px] flex-1">
        {menuItems.map((item) => {
          if (lighthouseHref && item.href === "/") return null;
          const isActive = item.isMatch(pathname, identifier);
          const Icon = isActive ? item.activeIcon : item.icon;
          const label = t(item.labelKey);
          const isNotifications = item.href === "/notifications";

          return (
            <li key={item.labelKey}>
              <CustomLink
                href={typeof item.href === "function" ? item.href(identifier) : item.href}
                className={cn(
                  "flex items-center gap-2 px-4 py-[9px] text-text-dark cursor-pointer transition-all duration-200",
                  isCollapsed && "justify-center px-0"
                )}
                aria-label={label}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="relative inline-flex shrink-0">
                  {isNotifications ? (
                    <NotificationBell isActive={isActive} className="[&_svg]:size-6" />
                  ) : (
                    <Icon
                      className={cn(
                        "size-6 transition-colors",
                        isActive ? "text-logo-cyan opacity-100" : "text-text-dark opacity-45"
                      )}
                    />
                  )}
                  {item.badge === "breathing-dot" && <BreathingDot />}
                  {item.badge === "unread-count" && <ChatUnreadBadge />}
                </span>
                {!isCollapsed && (
                  <span
                    className={cn(
                      "text-sm whitespace-nowrap transition-all duration-300",
                      isActive ? "font-medium" : "font-normal"
                    )}
                  >
                    {label}
                  </span>
                )}
              </CustomLink>
            </li>
          );
        })}
      </ul>

      {/* Account menu at bottom */}
      <AccountMenu isCollapsed={isCollapsed} />
    </nav>
  );
};
