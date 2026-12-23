import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CommentSection, type IComment } from "../comment-section";

vi.mock("@daodao/api", () => ({
  useReactions: () => ({ data: undefined, mutate: vi.fn() }),
  removeReaction: vi.fn(),
  upsertReaction: vi.fn(),
}));
vi.mock("@daodao/assets", () => ({ DialogOutlineSvg: () => null }));
vi.mock("@daodao/auth", () => ({ useAuth: () => ({ isAuthenticated: false }) }));
vi.mock("@daodao/i18n", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@daodao/i18n/navigation", () => ({
  usePathname: () => "/practices/p/check-ins/1",
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@daodao/features-mention", () => ({
  MentionInput: () => <textarea aria-label="Comment" />,
  useMentionInput: () => ({
    handleMentionSelect: vi.fn(),
    getActiveMentionIds: () => [],
    reset: vi.fn(),
  }),
}));
vi.mock("@daodao/ui/components/avatar", () => ({
  Avatar: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  AvatarFallback: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  AvatarImage: () => null,
}));
vi.mock("@daodao/ui/components/custom-link", () => ({
  CustomLink: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@daodao/ui/components/button", () => ({
  Button: ({ children }: { children: ReactNode }) => <button type="button">{children}</button>,
}));
vi.mock("@daodao/ui/components/sonner", () => ({ toast: { success: vi.fn() } }));
vi.mock("@daodao/ui/hooks/use-dialog", () => ({
  useDialog: () => ({ openWarningDialog: vi.fn() }),
}));
vi.mock("@/components/copy-link-button", () => ({ CopyLinkButton: () => null }));
vi.mock("../reaction-picker-button", () => ({ ReactionPickerButton: () => null }));

const comments: IComment[] = [
  {
    id: "parent",
    author: { name: "Demo learner" },
    content: "Another comment remains readable",
    time: "Today",
    replies: [{ id: "reply", author: { name: "Demo learner" }, content: "Reply", time: "Today" }],
  },
];

function render(focusedCommentId?: string, commentsLoading = false, items = comments) {
  return renderToStaticMarkup(
    <CommentSection
      checkInHref="/practices/p/check-ins/1"
      focusedCommentId={focusedCommentId}
      commentsLoading={commentsLoading}
      comments={items}
      selectedReactions={[]}
      onSubmit={vi.fn()}
    />
  );
}

describe("shared comment fallback", () => {
  it("keeps the panel and other comments readable when a target is missing", () => {
    const html = render("deleted-comment");
    expect(html).toContain("<output");
    expect(html).toContain("comments_target_unavailable");
    expect(html).toContain("Another comment remains readable");
    expect(html).toContain('aria-label="Comment"');
    expect(html).not.toContain('id="comment-deleted-comment"');
  });

  it("shows the fallback after a request fails without returning any comments", () => {
    expect(render("missing", false, [])).toContain("comments_target_unavailable");
  });

  it("waits for loading or revalidation to finish before calling a target unavailable", () => {
    expect(render("missing", true, [])).not.toContain("comments_target_unavailable");
  });

  it.each(["parent", "reply"])("keeps a loaded target available: %s", (id) => {
    const html = render(id);
    expect(html).not.toContain("comments_target_unavailable");
    expect(html).toContain(`id="comment-${id}"`);
  });

  it("does not show a missing-target notice for a normal or empty thread", () => {
    expect(render()).not.toContain("comments_target_unavailable");
    expect(render(undefined, false, [])).not.toContain("comments_target_unavailable");
  });
});
