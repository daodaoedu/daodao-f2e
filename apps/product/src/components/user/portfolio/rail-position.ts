/** 與 portfolio.module.css 的 .rail top 一致 */
export const RAIL_TOP = 88;
/** 右欄底部與視窗底緣保留的距離 */
export const RAIL_GAP = 24;

/**
 * 右欄放得進視窗時沿用 CSS 的 sticky top；比視窗高時改為以底部黏住，
 * 讓整頁捲動就能看到全部服務與聯絡入口，不需要欄內捲軸（#633）。
 */
export function railStickyTop(viewportHeight: number, railHeight: number): string {
  const bottomAligned = viewportHeight - railHeight - RAIL_GAP;
  return bottomAligned < RAIL_TOP ? `${bottomAligned}px` : "";
}

/** 給 <aside> 的 callback ref：依右欄高度與視窗高度持續調整 top */
export function pinRail(aside: HTMLElement | null) {
  if (!aside) return;
  const place = () => {
    aside.style.top = railStickyTop(window.innerHeight, aside.offsetHeight);
  };
  place();
  const observer = new ResizeObserver(place);
  observer.observe(aside);
  window.addEventListener("resize", place);
  return () => {
    observer.disconnect();
    window.removeEventListener("resize", place);
  };
}
