export const QUOTE_CARD_COLORS = ["bg-[#FCDD84]", "bg-[#D4EEF4]", "bg-[#A8E0E0]"] as const;

export function PracticeSummaryQuoteMark() {
  return (
    <span aria-hidden="true" className="text-3xl font-extrabold leading-none text-white/55">
      &ldquo;
    </span>
  );
}
