import type { ReactNode } from "react";

interface ExploreDetailShellProps {
  children: ReactNode;
}

/**
 * 探索頁點進去的介紹頁外框（共同挑戰介紹頁，daodao#570）：
 * 與活動介紹頁（/activities/[cohortId]）一致——不在共用版型內（沒有側欄、頁尾與訪客頁首），
 * 白底、內容寬 960 與間距照 ActivityDetailView；標題由內容自己放。
 */
export function ExploreDetailShell({ children }: ExploreDetailShellProps) {
  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto flex w-full max-w-[960px] flex-col gap-[22px] px-4 pt-7 pb-18 min-[481px]:gap-6 min-[481px]:pt-8">
        {children}
      </main>
    </div>
  );
}
