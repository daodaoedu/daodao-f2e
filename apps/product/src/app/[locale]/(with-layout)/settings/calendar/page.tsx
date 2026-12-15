import { PageShell } from "@/components/layout";
import { CalendarIntegrationSettings } from "@/components/settings/calendar-integration-settings";

export default function CalendarIntegrationSettingsPage() {
  return (
    <PageShell headerProps={{ leftAction: "back", leftLabel: "", title: "" }}>
      <CalendarIntegrationSettings />
    </PageShell>
  );
}
