export const LIGHTHOUSE_SAMPLE_SECTIONS = [
  "dashboard",
  "roster",
  "focus",
  "feed",
  "outcome",
] as const;
export type LighthouseSampleSection = (typeof LIGHTHOUSE_SAMPLE_SECTIONS)[number];

export function lighthouseSampleSection(value: unknown): LighthouseSampleSection {
  return LIGHTHOUSE_SAMPLE_SECTIONS.find((section) => section === value) ?? "dashboard";
}

export function lighthouseSampleHref(section: LighthouseSampleSection = "dashboard") {
  return section === "dashboard" ? "/lighthouse/sample" : "/lighthouse/sample?view=" + section;
}
