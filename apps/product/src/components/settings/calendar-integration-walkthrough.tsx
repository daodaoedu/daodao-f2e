"use client";

import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { cn } from "@daodao/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  Home,
  MessageCircle,
  Settings,
  Users,
} from "lucide-react";
import { useState } from "react";
import { CalendarIntegrationSettings } from "./calendar-integration-settings";

type WalkthroughStage = "home" | "settings" | "calendar";

const settingRows = [
  { key: "settings_preferences", icon: Users },
  { key: "settings_account", icon: Settings },
  { key: "settings_public_info", icon: Users },
  { key: "settings_notifications", icon: Bell },
  { key: "settings_calendar_integration", icon: CalendarDays },
] as const;

export function CalendarIntegrationWalkthrough() {
  const t = useTranslations("app_product");
  const [stage, setStage] = useState<WalkthroughStage>("home");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const stepNumber = { home: 1, settings: 2, calendar: 3 }[stage];

  return (
    <div className="mx-auto w-full max-w-6xl pb-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CDEBE8] bg-white/90 px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-logo-cyan">
            {t("calendar_poc_walkthrough_label")}
          </p>
          <p className="mt-0.5 text-sm text-text-gray">{t("calendar_poc_walkthrough_path")}</p>
        </div>
        <span className="rounded-full bg-[#EAF8F6] px-3 py-1 text-xs font-medium text-[#0D7773]">
          {t("calendar_poc_step", { current: stepNumber, total: 3 })}
        </span>
      </div>

      <div className="flex min-h-[620px] overflow-hidden rounded-3xl border border-[#DDE9E8] bg-[#F8FBFA] shadow-sm">
        <aside className="relative flex w-14 shrink-0 flex-col border-r border-[#DDE9E8] bg-[#F9FEFF] px-1.5 py-5 sm:w-36 sm:px-3">
          <div className="mb-7 px-2 text-center text-lg font-semibold tracking-tight text-[#0D7773] sm:text-left">
            <span className="sm:hidden">D</span>
            <span className="hidden sm:inline">{t("calendar_poc_product_name")}</span>
          </div>
          <nav className="flex flex-col gap-1.5" aria-label={t("calendar_poc_primary_navigation")}>
            <SidebarItem icon={Home} label={t("calendar_poc_home")} active={stage === "home"} />
            <SidebarItem icon={CalendarDays} label={t("calendar_poc_spaces")} />
            <SidebarItem icon={MessageCircle} label={t("calendar_poc_messages")} />
            <SidebarItem icon={Users} label={t("calendar_poc_lighthouse")} />
            <SidebarItem icon={Bell} label={t("calendar_poc_notifications")} />
          </nav>

          {accountMenuOpen && (
            <div className="absolute bottom-[74px] left-3 z-10 w-[214px] overflow-hidden rounded-2xl border border-[#E4EAE9] bg-white py-2 shadow-[0_14px_34px_rgba(15,48,54,0.16)]">
              <p className="truncate border-b border-[#EEF3F3] px-4 py-2 text-xs text-light-gray">
                {t("calendar_google_account_demo")}
              </p>
              <Button
                variant="ghost"
                animation="none"
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setStage("settings");
                }}
                className="flex h-auto w-full justify-start rounded-none items-center gap-2 px-4 py-2.5 text-left text-sm text-text-dark transition-colors hover:bg-[#F0F9F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-logo-cyan"
              >
                <Settings className="size-4 text-light-gray" aria-hidden="true" />
                {t("account_settings")}
              </Button>
            </div>
          )}

          <Button
            variant="ghost"
            animation="none"
            type="button"
            aria-label={t("calendar_poc_open_avatar_menu")}
            aria-expanded={accountMenuOpen}
            onClick={() => setAccountMenuOpen((open) => !open)}
            className={cn(
              "mt-auto flex h-auto items-center justify-center gap-2 rounded-xl px-1 py-2 text-left transition-colors hover:bg-[#F0F9F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-logo-cyan sm:justify-start sm:px-2",
              accountMenuOpen && "bg-[#EAF8F6]"
            )}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-logo-cyan text-sm font-semibold text-white">
              C
            </span>
            <span className="hidden truncate text-xs font-medium text-text-dark sm:block">
              {t("calendar_poc_demo_user")}
            </span>
          </Button>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-light-gray">{t("calendar_poc_product_name")}</p>
              <h1 className="mt-1 text-xl font-semibold text-text-dark">
                {stage === "home" && t("calendar_poc_home_title")}
                {stage === "settings" && t("calendar_poc_settings_title")}
              </h1>
            </div>
          </div>

          {stage === "home" && <HomePreview t={t} />}

          {stage === "settings" && (
            <div className="mx-auto max-w-2xl">
              <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#E4EAE9] bg-white p-4">
                <span className="flex size-12 items-center justify-center rounded-full bg-logo-cyan text-lg font-semibold text-white">
                  C
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-text-dark">
                    {t("calendar_poc_demo_user")}
                  </p>
                  <p className="truncate text-sm text-light-gray">
                    {t("calendar_google_account_demo")}
                  </p>
                </div>
              </div>
              <div className="overflow-hidden rounded-2xl border border-[#E4EAE9] bg-white">
                {settingRows.map((row) => {
                  const Icon = row.icon;
                  const isCalendar = row.key === "settings_calendar_integration";
                  return (
                    <Button
                      variant="ghost"
                      animation="none"
                      type="button"
                      key={row.key}
                      onClick={() => isCalendar && setStage("calendar")}
                      disabled={!isCalendar}
                      className={cn(
                        "flex h-auto w-full justify-start rounded-none items-center gap-3 border-b border-[#EEF3F3] px-4 py-4 text-left last:border-b-0",
                        isCalendar
                          ? "cursor-pointer bg-[#F5FBFA] text-text-dark hover:bg-[#EAF8F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-logo-cyan"
                          : "cursor-default text-text-gray"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          isCalendar ? "text-logo-cyan" : "text-light-gray"
                        )}
                        aria-hidden="true"
                      />
                      <span className="flex-1 text-sm">{t(row.key)}</span>
                      {isCalendar && (
                        <ChevronRight className="size-4 text-light-gray" aria-hidden="true" />
                      )}
                    </Button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-light-gray">
                {t("calendar_poc_settings_hint")}
              </p>
            </div>
          )}

          {stage === "calendar" && (
            <CalendarIntegrationSettings
              initialConnected={false}
              onBack={() => setStage("settings")}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function SidebarItem({
  icon: Icon,
  label,
  active,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl px-2 py-2 text-xs",
        active ? "bg-[#EAF8F6] font-medium text-[#0D7773]" : "text-text-gray"
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="hidden truncate sm:inline">{label}</span>
    </div>
  );
}

function HomePreview({ t }: { t: ReturnType<typeof useTranslations<"app_product">> }) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-3xl bg-gradient-to-br from-[#E8F9F6] to-[#F2FAFF] p-5 sm:p-7">
        <p className="text-sm text-[#0D7773]">{t("calendar_poc_home_greeting")}</p>
        <h2 className="mt-1 text-2xl font-semibold text-text-dark">
          {t("calendar_poc_home_heading")}
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-text-gray">
          {t("calendar_poc_home_desc")}
        </p>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E4EAE9] bg-white p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-text-dark">
            <CalendarDays className="size-4 text-logo-cyan" aria-hidden="true" />
            {t("calendar_poc_upcoming_title")}
          </div>
          <p className="mt-2 text-sm text-text-gray">{t("calendar_demo_session_1")}</p>
        </div>
        <div className="rounded-2xl border border-[#E4EAE9] bg-white p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-text-dark">
            <Users className="size-4 text-logo-cyan" aria-hidden="true" />
            {t("calendar_poc_cohorts_title")}
          </div>
          <p className="mt-2 text-sm text-text-gray">{t("calendar_demo_cohort_1")}</p>
        </div>
      </div>
      <p className="mt-5 rounded-xl border border-dashed border-[#9EDBD4] bg-white/70 px-4 py-3 text-sm text-[#0D7773]">
        {t("calendar_poc_avatar_hint")}
      </p>
    </div>
  );
}
