import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { CopyCohortCheckInLink } from "../copy-cohort-check-in-link";

const click = vi.hoisted(() => ({ handler: async () => {} }));
vi.mock("@daodao/i18n", () => ({
  useLocale: () => "zh-TW",
  useTranslations: () => (key: string) => key,
}));
vi.mock("@daodao/ui/components/sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@daodao/ui/components/button", () => ({
  Button: ({ onClick, children }: { onClick: () => Promise<void>; children: ReactNode }) => {
    click.handler = onClick;
    return createElement("button", { type: "button" }, children);
  },
}));

afterEach(() => vi.unstubAllGlobals());

it.each([54, 53])("copies an absolute member check-in URL for cohort %i", async (cohortId) => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("window", { location: { origin: "https://learn.example" } });
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  renderToStaticMarkup(
    createElement(CopyCohortCheckInLink, {
      cohortId,
      templates: [
        { id: 49, title: "Workshop", boundCohortIds: [cohortId] },
        { id: 92, title: "Another workshop", boundCohortIds: [100] },
      ],
    })
  );
  await click.handler();
  expect(writeText).toHaveBeenCalledWith(
    `https://learn.example/zh-TW/cohorts/${cohortId}/templates/49/check-in`
  );
});
