"use client";

import type { ReactNode } from "react";
import { ExploreGuestHeader } from "@/components/activity/explore-guest-header";
import { useLayoutGuest } from "@/components/layout/session-hint";

interface ExploreDetailShellProps {
  /** 訪客登入後要回到的頁面 */
  guestRedirect: string;
  children: ReactNode;
}

/**
 * 探索頁點進去的介紹頁外框（共同挑戰介紹頁，daodao#570）：
 * 白底、內容寬與間距對齊活動介紹頁（/activities/[cohortId]），訪客另有頁首可登入；標題由內容自己放。
 */
export function ExploreDetailShell({ guestRedirect, children }: ExploreDetailShellProps) {
  const showGuestHeader = useLayoutGuest();

  return (
    <div className="min-h-screen bg-white">
      {showGuestHeader && <ExploreGuestHeader redirect={guestRedirect} />}
      <main
        className={
          // 登入時手機版左上有固定 logo（側邊導覽 mobile），內容要讓開
          showGuestHeader
            ? "mx-auto flex w-full max-w-[960px] flex-col gap-[22px] px-4 pt-7 pb-18 min-[481px]:gap-6 min-[481px]:pt-8"
            : "mx-auto flex w-full max-w-[960px] flex-col gap-[22px] px-4 pt-[68px] pb-18 min-[481px]:gap-6 md:pt-8"
        }
      >
        {children}
      </main>
    </div>
  );
}
