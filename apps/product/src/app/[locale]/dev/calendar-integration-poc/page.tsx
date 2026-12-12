import { getEnv } from "@daodao/config";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout";
import { CalendarIntegrationWalkthrough } from "@/components/settings/calendar-integration-walkthrough";

export default function CalendarIntegrationPocPage() {
  if (getEnv("NODE_ENV") !== "development") notFound();
  return (
    <PageShell>
      <CalendarIntegrationWalkthrough />
    </PageShell>
  );
}
