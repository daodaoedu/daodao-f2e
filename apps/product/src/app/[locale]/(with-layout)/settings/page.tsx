"use client";

import { useTranslations } from "@daodao/i18n";
import { PageShell } from "@/components/layout";
import { SettingsList, SettingsUserCard } from "@/components/settings";

export default function SettingsPage() {
  const t = useTranslations("app_product");
  return (
    <PageShell headerProps={{ leftAction: "back", leftLabel: "", title: t("nav_settings") }}>
      <SettingsUserCard />
      <SettingsList />
    </PageShell>
  );
}
