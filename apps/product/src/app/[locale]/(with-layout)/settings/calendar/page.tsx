import { getEnv } from "@daodao/config";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout";
import { CalendarIntegrationSettings } from "@/components/settings/calendar-integration-settings";

export default function CalendarIntegrationSettingsPage() {
  if (getEnv("NODE_ENV") !== "development") notFound();
  return (
    <PageShell headerProps={{ leftAction: "back", leftLabel: "", title: "" }}>
      <CalendarIntegrationSettings />
    </PageShell>
  );
}
