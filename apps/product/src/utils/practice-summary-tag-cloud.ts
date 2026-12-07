interface SummaryTag {
  tag: string;
  count: number;
}

const FIXED_POSITIONS = [
  "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-text-dark",
  "absolute left-[7%] top-[66%] -translate-y-1/2 text-[#6D8F27]",
  "absolute right-[7%] top-[22%] text-[#94651C]",
  "absolute right-[25%] bottom-[12%] [writing-mode:vertical-rl] text-logo-cyan",
];
const FLOW_COLORS = ["text-text-dark", "text-[#6D8F27]", "text-[#94651C]"];

/** Same ordering, relative positions and font-size ratios on the page and share card. */
export function getSummaryTagCloud(tags: readonly SummaryTag[]) {
  const ordered = tags.map((tag, index) => ({ ...tag, index }));
  ordered.sort((first, second) => second.count - first.count || first.index - second.index);
  const counts = ordered.map(({ count }) => count);
  const min = Math.min(...counts);
  const max = Math.max(...counts);
  const fixed = ordered.length <= FIXED_POSITIONS.length;

  return {
    containerClassName: fixed
      ? "relative min-h-40"
      : "grid min-h-40 grid-cols-[repeat(3,auto)] content-center items-center justify-items-center gap-x-3 gap-y-4",
    entries: ordered.map(({ tag, count }, index) => ({
      tag,
      count,
      className: fixed
        ? `whitespace-nowrap ${FIXED_POSITIONS[index]}`
        : `min-w-0 max-w-full break-words text-center [overflow-wrap:anywhere] ${FLOW_COLORS[index % FLOW_COLORS.length]}`,
      fontScale: min === max ? 1.5 : 1 + ((count - min) / (max - min)) * 2,
    })),
  };
}
