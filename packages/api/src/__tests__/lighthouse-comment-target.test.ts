import { beforeEach, describe, expect, it, vi } from "vitest";
import { lighthouseMessageListResponseSchema, sendLighthouseMessage } from "../services/cohort";

const { post } = vi.hoisted(() => ({ post: vi.fn().mockResolvedValue({ data: {} }) }));
vi.mock("../client", () => ({ client: { POST: post } }));

const PATH =
  "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/participants/{userId}/messages";
const SUBMISSION = "6f1c1f0e-8a8e-4c55-9a64-0d1a4a0f1c11";

describe("Lighthouse comment target contract (FR-011／FR-023)", () => {
  beforeEach(() => post.mockClear());

  it("sends the selected check-in and submission id without any legacy category", async () => {
    await sendLighthouseMessage(1, 2, 3, {
      practiceId: 4,
      checkinId: 5,
      body: "Demo reply",
      submissionId: SUBMISSION,
    });
    expect(post).toHaveBeenCalledWith(PATH, {
      params: { path: { programId: 1, cohortId: 2, userId: 3 } },
      body: { practiceId: 4, checkinId: 5, body: "Demo reply", submissionId: SUBMISSION },
    });
  });

  it("leaves the target at practice level when no check-in is selected", async () => {
    await sendLighthouseMessage(1, 2, 3, {
      practiceId: 4,
      body: "Demo practice comment",
      submissionId: SUBMISSION,
    });
    expect(post).toHaveBeenCalledWith(PATH, {
      params: { path: { programId: 1, cohortId: 2, userId: 3 } },
      body: { practiceId: 4, body: "Demo practice comment", submissionId: SUBMISSION },
    });
  });

  it("keeps source, check-in link, author role and target availability for every entry", () => {
    const entry = {
      commentId: 10,
      messageId: null,
      practiceId: 4,
      parentId: null,
      body: "Demo reply",
      senderUserId: 6,
      senderNickname: "Demo coach",
      sentAt: "2026-11-22T00:00:00.000Z",
      authorRole: "coach" as const,
      targetAvailable: true,
    };
    const result = lighthouseMessageListResponseSchema.parse({
      success: true,
      timestamp: "2026-11-22T00:00:00.000Z",
      data: {
        participant: { userId: 3, nickname: "Demo learner", avatar: null },
        practiceId: 4,
        total: 3,
        items: [
          { ...entry, id: "c:10", visibility: "private", source: "lighthouse", checkinId: 5 },
          {
            ...entry,
            id: "c:11",
            commentId: 11,
            source: "checkin",
            checkinId: 9,
            sentAt: null,
            authorRole: "unknown",
            targetAvailable: false,
          },
          {
            ...entry,
            id: "m:10",
            commentId: null,
            messageId: 10,
            source: "practice",
            checkinId: null,
          },
        ],
      },
    });
    expect(result.data.items.map((item) => item.visibility)).toEqual([
      "private",
      undefined,
      undefined,
    ]);
    expect(
      result.data.items.map(({ id, source, checkinId, authorRole, targetAvailable }) => ({
        id,
        source,
        checkinId,
        authorRole,
        targetAvailable,
      }))
    ).toEqual([
      {
        id: "c:10",
        source: "lighthouse",
        checkinId: 5,
        authorRole: "coach",
        targetAvailable: true,
      },
      {
        id: "c:11",
        source: "checkin",
        checkinId: 9,
        authorRole: "unknown",
        targetAvailable: false,
      },
      {
        id: "m:10",
        source: "practice",
        checkinId: null,
        authorRole: "coach",
        targetAvailable: true,
      },
    ]);
  });

  it("rejects a history entry that drops the author role instead of guessing a colour", () => {
    const result = lighthouseMessageListResponseSchema.safeParse({
      success: true,
      timestamp: "2026-11-22T00:00:00.000Z",
      data: {
        participant: { userId: 3, nickname: null, avatar: null },
        practiceId: 4,
        total: 1,
        items: [
          {
            id: "c:1",
            commentId: 1,
            messageId: null,
            source: "practice",
            practiceId: 4,
            checkinId: null,
            parentId: null,
            body: "x",
            senderUserId: 1,
            senderNickname: null,
            sentAt: null,
            targetAvailable: true,
          },
        ],
      },
    });
    expect(result.success).toBe(false);
  });
});
