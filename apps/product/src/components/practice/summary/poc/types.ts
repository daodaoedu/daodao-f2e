import type { PracticeSummary } from "@daodao/api";

export interface PracticeSummaryPocData extends PracticeSummary {
  cohortName?: string;
  organizationName?: string;
}
