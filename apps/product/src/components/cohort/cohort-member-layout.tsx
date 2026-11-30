import type { ReactNode } from "react";
import { BackgroundAnimation, Banner } from "@/components/layout";

export function CohortMemberLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <Banner />
      <BackgroundAnimation />
      <main className="relative z-[25] bg-very-light-gray pb-[72px]">
        <div className="mx-auto max-w-[640px] px-4 pt-4">{children}</div>
      </main>
    </div>
  );
}
