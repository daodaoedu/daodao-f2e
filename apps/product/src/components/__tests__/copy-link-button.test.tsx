import { getPathname } from "@daodao/i18n/navigation";
import { toast } from "@daodao/ui/components/sonner";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CopyLinkButton } from "../copy-link-button";

type CopyClickEvent = { preventDefault: () => void; stopPropagation: () => void };
const click = vi.hoisted(() => ({
  handler: async (_event: CopyClickEvent) => {},
  locale: "zh-TW",
}));
vi.mock("@daodao/i18n", () => ({
  useLocale: () => click.locale,
  useTranslations: () => (key: string) => key,
}));
vi.mock("@daodao/i18n/navigation", () => ({
  getPathname: vi.fn(({ locale, href }: { locale: string; href: string }) =>
    locale === "en" ? `/en${href}` : href
  ),
}));
vi.mock("@daodao/ui/components/sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@daodao/ui/components/button", () => ({
  Button: ({
    onClick,
    children,
  }: {
    onClick: (event: CopyClickEvent) => Promise<void>;
    children: ReactNode;
  }) => {
    click.handler = onClick;
    return createElement("button", { type: "button" }, children);
  },
}));

const writeText = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  click.locale = "zh-TW";
  writeText.mockResolvedValue(undefined);
  vi.stubGlobal("window", {
    location: { origin: "https://learn.example", pathname: "/spaces/personal" },
  });
  vi.stubGlobal("navigator", { clipboard: { writeText } });
});
afterEach(() => vi.unstubAllGlobals());

it.each([
  "/activities/64",
  "/practices/practice-a",
  "/practices/practice-a/check-ins/1191",
  "/practices/practice-a/check-ins/1191?comments=1",
  "/practices/practice-a/check-ins/1191?comments=1&commentId=321",
  "/practices/practice-a/summary",
])("copies the item's localized URL from another page for %s", async (href) => {
  const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
  const onCopied = vi.fn();
  renderToStaticMarkup(createElement(CopyLinkButton, { href, showLabel: true, onCopied }));
  await click.handler(event);
  expect(getPathname).toHaveBeenCalledWith({ locale: "zh-TW", href });
  expect(writeText).toHaveBeenCalledWith(`https://learn.example${href}`);
  expect(event.preventDefault).toHaveBeenCalledOnce();
  expect(event.stopPropagation).toHaveBeenCalledOnce();
  expect(toast.success).toHaveBeenCalledWith("share_link_copy_success");
  expect(onCopied).toHaveBeenCalledOnce();
});

it("keeps existing detail buttons copying the current page", async () => {
  renderToStaticMarkup(createElement(CopyLinkButton));
  await click.handler({ preventDefault: vi.fn(), stopPropagation: vi.fn() });
  expect(writeText).toHaveBeenCalledWith("https://learn.example/spaces/personal");
});

it("uses the current routing convention for English links", async () => {
  click.locale = "en";
  renderToStaticMarkup(createElement(CopyLinkButton, { href: "/activities/64" }));
  await click.handler({ preventDefault: vi.fn(), stopPropagation: vi.fn() });
  expect(writeText).toHaveBeenCalledWith("https://learn.example/en/activities/64");
  expect(getPathname).toHaveBeenCalledWith({ locale: "en", href: "/activities/64" });
});

it("shows failure feedback and keeps the menu available for retry", async () => {
  writeText.mockRejectedValueOnce(new Error("Clipboard unavailable"));
  const onCopied = vi.fn();
  renderToStaticMarkup(createElement(CopyLinkButton, { href: "/practices/practice-a", onCopied }));
  await click.handler({ preventDefault: vi.fn(), stopPropagation: vi.fn() });
  expect(toast.error).toHaveBeenCalledWith("share_link_copy_failed");
  expect(toast.success).not.toHaveBeenCalled();
  expect(onCopied).not.toHaveBeenCalled();
});

it.each([
  true,
  false,
])("reports the actual legacy copy result (%s) without Clipboard API", async (success) => {
  vi.stubGlobal("navigator", {});
  const field = { style: {}, value: "", setAttribute() {}, select() {}, remove() {} };
  const execCommand = vi.fn(() => success);
  vi.stubGlobal("document", {
    createElement: () => field,
    body: { appendChild() {} },
    execCommand,
  });
  const onCopied = vi.fn();
  renderToStaticMarkup(createElement(CopyLinkButton, { href: "/activities/64", onCopied }));
  await click.handler({ preventDefault: vi.fn(), stopPropagation: vi.fn() });
  expect(field.value).toBe("https://learn.example/activities/64");
  expect(execCommand).toHaveBeenCalledWith("copy");
  expect(onCopied).toHaveBeenCalledTimes(success ? 1 : 0);
  expect(toast.success).toHaveBeenCalledTimes(success ? 1 : 0);
  expect(toast.error).toHaveBeenCalledTimes(success ? 0 : 1);
});
