import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TaskStatus } from "@/constants/task-status";
import { CompletedTaskCard } from "../completed-task-card";
import { InProgressTaskCard } from "../in-progress-task-card";

vi.mock("@daodao/i18n", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@daodao/assets", () => ({
  ArrowRightOutlineSvg: () => null,
  MessagesSvg: () => null,
  BlueSvg: () => null,
  GreenSvg: () => null,
  PinkSvg: () => null,
  YellowSvg: () => null,
}));
vi.mock("@daodao/ui/components/custom-link", () => ({
  CustomLink: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@daodao/ui/components/badge", () => ({
  Badge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("@daodao/ui/components/button", () => ({
  Button: ({ children }: { children: ReactNode }) => <button type="button">{children}</button>,
}));
vi.mock("@daodao/ui/components/progress", () => ({ Progress: () => null }));
vi.mock("@/components/check-in", () => ({ CheckInButton: () => null }));
vi.mock("@/components/copy-link-button", () => ({
  CopyLinkCardMenu: ({ href }: { href: string }) => <span data-copy-href={href} />,
}));

const props = {
  title: "Private saved practice",
  description: "Visible to the current learner",
  checkInCount: 0,
  progress: 0,
  messagesCount: 0,
  isUnreadMessages: false,
  theme: "#FCDD84",
};

describe("saved practice copy entries", () => {
  it.each([
    TaskStatus.draft,
    TaskStatus.inProgress,
  ])("keeps a saved %s practice copy link independent of cohort navigation", (status) => {
    const html = renderToStaticMarkup(
      <InProgressTaskCard
        {...props}
        id="saved-practice"
        status={status}
        presentation="cohort"
        cohortId={42}
      />
    );
    expect(html).toContain('data-copy-href="/practices/saved-practice"');
    expect(html).toContain('href="/practices/saved-practice?view=cohort-member&amp;cohortId=42"');
  });

  it.each(["", "   "])("omits copy controls when there is no saved content ID: %j", (id) => {
    const html = renderToStaticMarkup(
      <InProgressTaskCard {...props} id={id} status={TaskStatus.draft} />
    );
    expect(html).not.toContain("data-copy-href");
  });

  it.each(["saved-practice", ""])("only copies saved completed practices: %j", (id) => {
    const html = renderToStaticMarkup(
      <CompletedTaskCard
        {...props}
        id={id}
        label="Completed"
        viewCount={0}
        commentCount={0}
        tags={[]}
      />
    );
    expect(html.includes("data-copy-href")).toBe(Boolean(id));
  });
});
