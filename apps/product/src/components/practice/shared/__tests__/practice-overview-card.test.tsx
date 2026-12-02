import { NextIntlClientProvider } from "@daodao/i18n";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import en from "../../../../../../../packages/i18n/src/locales/en/practice.json";
import zh from "../../../../../../../packages/i18n/src/locales/zh-TW/practice.json";
import { PracticeOverviewCard } from "../practice-overview-card";

vi.mock("@daodao/i18n/navigation", () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) =>
    createElement("a", { href }, children),
}));
vi.mock("@/components/social", () => ({ ReactionSection: () => null }));

type Schedule = NonNullable<Parameters<typeof PracticeOverviewCard>[0]["schedule"]>;

function renderCard(schedule: Partial<Schedule>, locale = "zh-TW") {
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale={locale}
      timeZone="Asia/Taipei"
      messages={{ practice: locale === "en" ? en : zh }}
    >
      <PracticeOverviewCard
        actionDescription="每天閱讀 20 分鐘"
        frequency="3-5"
        durationMinutes={20}
        progress={300}
        showProgress
        schedule={{ startDate: null, durationDays: null, executionTiming: [], ...schedule }}
      />
    </NextIntlClientProvider>
  );
}

const timingCell = (markup: string) =>
  markup
    .match(/執行時機<\/dt><dd[^>]*>(.*?)<\/dd>|Execution Timing<\/dt><dd[^>]*>(.*?)<\/dd>/)
    ?.slice(1)
    .find(Boolean);

describe("practice overview card schedule", () => {
  it("shows 未設定 instead of assuming a timing when the practice has none", () => {
    expect(timingCell(renderCard({}))).toBe("未設定");
    expect(timingCell(renderCard({}, "en"))).toBe("Not set");
  });

  it("lists the selected timings followed by the custom timing text", () => {
    const markup = renderCard({
      executionTiming: ["commute", "beforeSleep"] as Schedule["executionTiming"],
      customTiming: "週六在咖啡廳",
    });
    expect(timingCell(markup)).toBe("通勤時 · 睡前 · 週六在咖啡廳");
  });

  it("omits the period block without a start date instead of fabricating one", () => {
    const markup = renderCard({ durationDays: 14 });
    expect(markup).not.toContain('role="progressbar"');
    expect(markup).not.toContain("剩下");
  });
});
