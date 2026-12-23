"use client";

import type { IShowcaseCheckIn } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Link } from "@daodao/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { CommentSection } from "@/components/check-in/reactions/comment-section";
import { WithLayoutFrame } from "@/components/layout/with-layout-frame";
import { CheckInShowcaseCard } from "@/components/showcase/CheckInShowcaseCard";

/** Synthetic content only. Its copied URL illustrates the canonical route shape. */
export default function CheckInFeedDemoPage() {
  const t = useTranslations("app_product");
  const commonT = useTranslations("common");
  const commentDemo = useSearchParams().get("commentDemo");
  const checkIn: IShowcaseCheckIn = {
    id: "1000000000",
    checkin_date: "2026-12-12",
    created_at: "2026-12-12T02:00:00.000Z",
    mood: "happy",
    note: t("copy_link_demo_note"),
    tags: [],
    image_urls: [],
    practice: {
      id: "11111111-1111-4111-8111-111111111111",
      title: t("copy_link_demo_practice"),
    },
    user: { id: "demo-learner", name: t("copy_link_demo_author") },
    comment_count: 0,
  };

  return (
    <WithLayoutFrame className="min-h-screen bg-very-light-gray">
      <main className="mx-auto flex max-w-[640px] flex-col gap-4 px-4 pb-24 pt-20 md:pt-8">
        <Link href="/" className="w-fit text-sm text-text-dark">
          {commonT("back")}
        </Link>
        <h1 className="text-xl font-semibold text-bg-dark">{t("copy_link_demo_title")}</h1>
        <p className="text-sm text-text-dark">{t("copy_link_demo_instructions")}</p>
        {commentDemo === "unavailable" || commentDemo === "loading" ? (
          <section className="rounded-xl bg-white p-4">
            <h2 className="mb-3 font-medium text-text-dark">{t("copy_link_demo_comment_title")}</h2>
            <CommentSection
              checkInHref={`/practices/${checkIn.practice.id}/check-ins/${checkIn.id}`}
              focusedCommentId="missing-demo-comment"
              commentsLoading={commentDemo === "loading"}
              comments={[
                {
                  id: "1000000000",
                  author: { name: t("copy_link_demo_author") },
                  content: t("copy_link_demo_note"),
                  time: "2026-12-12",
                },
              ]}
              selectedReactions={[]}
              onSubmit={() => {}}
            />
          </section>
        ) : (
          <CheckInShowcaseCard {...checkIn} />
        )}
      </main>
    </WithLayoutFrame>
  );
}
