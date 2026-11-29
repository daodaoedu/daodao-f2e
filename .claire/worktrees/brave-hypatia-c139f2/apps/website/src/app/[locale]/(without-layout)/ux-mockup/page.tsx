import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "UX Mockup Index",
  robots: { index: false },
};

const mockups = [
  {
    href: "/ux-mockup/onboarding-bubbles",
    title: "新用戶引導 — 煩惱泡泡",
    description: "新用戶填寫資料前，透過戳泡泡互動了解島島解決的問題，解鎖 CTA",
    status: "ready" as const,
  },
];

export default function UxMockupIndexPage() {
  return (
    <div className="min-h-screen bg-very-light-gray px-6 py-16 font-sans">
      <div className="mx-auto max-w-2xl">
        <div className="mb-2 inline-block rounded-full bg-logo-orange px-3 py-1 text-xs font-medium text-white">
          UX Mockup
        </div>
        <h1 className="mb-2 text-3xl font-bold text-primary-darker">互動原型清單</h1>
        <p className="mb-10 text-sm text-basic-400">僅供內部設計驗證使用，不對外開放。</p>

        <div className="flex flex-col gap-4">
          {mockups.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="group flex items-start justify-between gap-4 rounded-2xl border border-black/6 bg-white px-6 py-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                <div className="mb-1 font-semibold text-basic-600 group-hover:text-primary-base transition-colors">
                  {m.title}
                </div>
                <div className="text-sm text-basic-400">{m.description}</div>
              </div>
              <span className="mt-0.5 shrink-0 rounded-full bg-primary-palest px-2.5 py-0.5 text-[11px] font-medium text-primary-darker">
                {m.status === "ready" ? "可預覽" : "進行中"}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
