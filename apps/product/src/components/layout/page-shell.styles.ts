import { cn } from "@daodao/ui/lib/utils";

/**
 * `(with-layout)` 頁面的外層 wrapper。
 *
 * `w-full` 而非 `w-screen`：外層 `(with-layout)/layout.tsx` 有 `md:pl-[144px]`，
 * `100vw` 會疊在 padding 上讓整頁右偏 144px（daodao#233）。
 */
export const PAGE_SHELL_WRAPPER_CLASS =
  "relative w-full min-h-screen z-10 overflow-hidden overflow-y-auto";

/**
 * `main` 預設：單欄 448px 置中。
 *
 * 上緣只留 12px：前面一定有頁首，頁首已有 16px 下緣；桌機再加大會讓頁首到內容空出 64px（daodao#577）。
 */
export const PAGE_SHELL_MAIN_CLASS = "max-w-[448px] mx-auto px-5 pb-[64px] pt-3";

/**
 * `PageHeader` 外框：寬度與左右內距跟 `main` 相同，返回／關閉鈕才會跟內容左右對齊（daodao#577）。
 * 內容較寬的頁面要用 `className` 傳入與 `main` 相同的 max-w。
 *
 * 手機上緣 68px 是為了避開固定的 logo（#966），桌機沒有 logo 只留 32px。
 */
export const PAGE_HEADER_CLASS =
  "relative max-w-[448px] mx-auto grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-5 pt-[68px] pb-4 md:pt-8";

export const pageShellWrapperClassName = (className?: string) =>
  cn(PAGE_SHELL_WRAPPER_CLASS, className);

export const pageShellMainClassName = (className?: string) => cn(PAGE_SHELL_MAIN_CLASS, className);
