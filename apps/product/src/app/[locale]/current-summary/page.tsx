import { CurrentSummaryDemoPage } from "@/components/practice/summary/poc/current-summary-demo-page";

export default async function CurrentSummaryOwnerRoute({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string | string[] }>;
}) {
  const { demo } = await searchParams;
  return <CurrentSummaryDemoPage isCelebrationDemo={demo === "celebration"} />;
}
