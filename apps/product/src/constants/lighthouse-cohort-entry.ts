export const LIGHTHOUSE_COHORT_ENTRY = {
  queryKey: "from",
  overview: "overview",
} as const;

export const LIGHTHOUSE_COHORT_OVERVIEW_QUERY = `?${LIGHTHOUSE_COHORT_ENTRY.queryKey}=${LIGHTHOUSE_COHORT_ENTRY.overview}`;
