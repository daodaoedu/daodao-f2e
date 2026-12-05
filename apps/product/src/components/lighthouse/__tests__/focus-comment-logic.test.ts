import { describe, expect, it } from "vitest";
import {
  canSubmitComment,
  checkinSelectionReducer,
  commentTargetKey,
  describeFocusReasons,
  formatDateInTimeZone,
  formatDateOnly,
  groupCommentsByCheckin,
  type ICommentLike,
  INITIAL_CHECKIN_SELECTION,
  openSubmission,
  practiceGroupOptionLabels,
  prepareSubmission,
  progressDisplay,
  resolveSelectedCheckin,
  rotateSubmission,
} from "../focus-comment-logic";

const comment = (overrides: Partial<ICommentLike> & { id: string }): ICommentLike => ({
  commentId: null,
  checkinId: null,
  parentId: null,
  sentAt: "2026-11-20T02:00:00.000Z",
  targetAvailable: true,
  ...overrides,
});
const ids = (threads: { comment: ICommentLike }[]) => threads.map((thread) => thread.comment.id);

describe("formatDateInTimeZone (FR-005 頁首日期)", () => {
  it("formats the evaluation time as the organisation's calendar day", () => {
    // 2026-11-25 17:30 UTC 已是台北 11/26 01:30
    expect(formatDateInTimeZone("2026-11-25T17:30:00.000Z", "Asia/Taipei")).toBe("2026/11/26");
    expect(formatDateInTimeZone("2026-11-25T17:30:00.000Z", "America/Los_Angeles")).toBe(
      "2026/11/25"
    );
  });

  it("returns nothing for an invalid time instead of inventing a date", () => {
    expect(formatDateInTimeZone("not-a-date", "Asia/Taipei")).toBe("");
  });
});

describe("formatDateOnly (checkin_date／首次打卡日)", () => {
  it("keeps the stored calendar day regardless of the viewer's timezone", () => {
    expect(formatDateOnly("2026-11-20T00:00:00.000Z")).toBe("2026/11/20");
    expect(formatDateOnly("2026-11-20")).toBe("2026/11/20");
  });

  it("shows nothing when there is no first check-in", () => {
    expect(formatDateOnly(null)).toBe("");
  });
});

describe("describeFocusReasons (FR-002／003／004)", () => {
  const base = {
    lastCheckinDate: "2026-11-20T00:00:00.000Z",
    hoursSinceLastCheckin: 100,
    events: [],
  };

  it("shows only the overdue reason with the gap and last check-in date", () => {
    expect(
      describeFocusReasons(
        {
          ...base,
          reason: "no_recent_checkin",
          // 舊的首次打卡事件不可與逾期未打卡混在同一列
          events: [{ kind: "first_checkin", checkinId: 1, occurredAt: "2026-11-20T01:00:00.000Z" }],
        },
        "Asia/Taipei"
      )
    ).toEqual([{ kind: "no_recent_checkin", days: 4, lastCheckinDate: "2026/11/20" }]);
  });

  it("lists each recent-progress event newest first, once per check-in and kind", () => {
    expect(
      describeFocusReasons(
        {
          ...base,
          reason: "recent_progress",
          events: [
            { kind: "month_milestone", checkinId: 9, occurredAt: "2026-11-25T23:00:00.000Z" },
            { kind: "return_after_break", checkinId: 9, occurredAt: "2026-11-25T23:00:00.000Z" },
            { kind: "month_milestone", checkinId: 9, occurredAt: "2026-11-25T23:00:00.000Z" },
            { kind: "first_checkin", checkinId: 3, occurredAt: "2026-10-01T01:00:00.000Z" },
          ],
        },
        "Asia/Taipei"
      )
    ).toEqual([
      { kind: "month_milestone", date: "2026/11/26" },
      { kind: "return_after_break", date: "2026/11/26" },
      { kind: "first_checkin", date: "2026/10/01" },
    ]);
  });
});

describe("groupCommentsByCheckin (FR-007)", () => {
  const loaded = new Set([10, 11]);

  it("nests check-in comments under their card newest first, undated ones last", () => {
    const groups = groupCommentsByCheckin(
      [
        comment({ id: "c:1", commentId: 1, checkinId: 10, sentAt: "2026-11-20T01:00:00.000Z" }),
        comment({ id: "c:2", commentId: 2, checkinId: 10, sentAt: null }),
        comment({ id: "c:3", commentId: 3, checkinId: 10, sentAt: "2026-11-22T01:00:00.000Z" }),
        comment({ id: "c:4", commentId: 4, checkinId: 11 }),
      ],
      loaded,
      false
    );
    expect(ids(groups.byCheckin.get(10) ?? [])).toEqual(["c:3", "c:1", "c:2"]);
    expect(ids(groups.byCheckin.get(11) ?? [])).toEqual(["c:4"]);
    expect(groups.practice).toEqual([]);
  });

  it("keeps practice comments separate even when sent close to a check-in", () => {
    const groups = groupCommentsByCheckin(
      [
        comment({ id: "m:1", checkinId: null }),
        comment({ id: "c:5", commentId: 5, checkinId: 10 }),
      ],
      loaded,
      false
    );
    expect(ids(groups.practice)).toEqual(["m:1"]);
    expect(ids(groups.byCheckin.get(10) ?? [])).toEqual(["c:5"]);
  });

  it("holds comments for a not-yet-loaded check-in until more pages arrive", () => {
    const orphan = comment({ id: "c:6", commentId: 6, checkinId: 99 });
    const beforeLoadMore = groupCommentsByCheckin([orphan], loaded, true);
    expect(ids(beforeLoadMore.pending)).toEqual(["c:6"]);
    expect(beforeLoadMore.practice).toEqual([]);

    const afterLoadMore = groupCommentsByCheckin([orphan], new Set([10, 11, 99]), false);
    expect(ids(afterLoadMore.byCheckin.get(99) ?? [])).toEqual(["c:6"]);
    expect(afterLoadMore.pending).toEqual([]);
  });

  it("marks comments whose check-in can no longer be viewed, never as practice comments", () => {
    const groups = groupCommentsByCheckin(
      [
        comment({ id: "c:7", commentId: 7, checkinId: 10, targetAvailable: false }),
        // 全部打卡都已載入仍找不到
        comment({ id: "c:8", commentId: 8, checkinId: 77 }),
      ],
      loaded,
      false
    );
    expect(ids(groups.unavailable)).toEqual(["c:7", "c:8"]);
    expect(groups.practice).toEqual([]);
    expect(groups.byCheckin.size).toBe(0);
  });

  it("hangs replies under their parent comment instead of listing them separately", () => {
    const groups = groupCommentsByCheckin(
      [
        comment({ id: "c:1", commentId: 1, checkinId: 10 }),
        comment({
          id: "c:2",
          commentId: 2,
          checkinId: 10,
          parentId: 1,
          sentAt: "2026-11-21T01:00:00.000Z",
        }),
        comment({
          id: "c:3",
          commentId: 3,
          checkinId: 10,
          parentId: 1,
          sentAt: "2026-11-23T01:00:00.000Z",
        }),
      ],
      loaded,
      false
    );
    const threads = groups.byCheckin.get(10) ?? [];
    expect(ids(threads)).toEqual(["c:1"]);
    expect(threads[0]?.replies.map((reply) => reply.id)).toEqual(["c:3", "c:2"]);
  });
});

describe("checkinSelectionReducer (FR-009)", () => {
  it("clears a selected check-in that is no longer listed, so the row can still be commented on (TP-006)", () => {
    const opened = checkinSelectionReducer(INITIAL_CHECKIN_SELECTION, {
      type: "open",
      contextKey: "7-100",
      defaultCheckinId: 999,
    });
    const cleared = checkinSelectionReducer(opened, { type: "clear" });
    expect(cleared.selectedCheckinId).toBeNull();
    expect(cleared.contextKey).toBe("7-100");
    expect(resolveSelectedCheckin(cleared.selectedCheckinId, [], false)).toEqual({
      status: "none",
    });
  });

  it("starts from the backend default target when a drawer opens", () => {
    const state = checkinSelectionReducer(INITIAL_CHECKIN_SELECTION, {
      type: "open",
      contextKey: "7-100",
      defaultCheckinId: 55,
    });
    expect(state.selectedCheckinId).toBe(55);
    expect(
      checkinSelectionReducer(state, { type: "open", contextKey: "7-100", defaultCheckinId: null })
        .selectedCheckinId
    ).toBeNull();
  });

  it("keeps at most one check-in: selecting B replaces A, clearing B leaves none", () => {
    let state = checkinSelectionReducer(INITIAL_CHECKIN_SELECTION, {
      type: "open",
      contextKey: "7-100",
      defaultCheckinId: null,
    });
    state = checkinSelectionReducer(state, { type: "toggle", checkinId: 1, checked: true });
    expect(state.selectedCheckinId).toBe(1);
    state = checkinSelectionReducer(state, { type: "toggle", checkinId: 2, checked: true });
    expect(state.selectedCheckinId).toBe(2);
    // 取消已不是選取中的 A 不影響 B
    state = checkinSelectionReducer(state, { type: "toggle", checkinId: 1, checked: false });
    expect(state.selectedCheckinId).toBe(2);
    state = checkinSelectionReducer(state, { type: "toggle", checkinId: 2, checked: false });
    expect(state.selectedCheckinId).toBeNull();
  });

  it("does not carry the previous person's target to another practice", () => {
    let state = checkinSelectionReducer(INITIAL_CHECKIN_SELECTION, {
      type: "open",
      contextKey: "7-100",
      defaultCheckinId: null,
    });
    state = checkinSelectionReducer(state, { type: "toggle", checkinId: 1, checked: true });
    state = checkinSelectionReducer(state, {
      type: "open",
      contextKey: "8-101",
      defaultCheckinId: null,
    });
    expect(state).toEqual({ contextKey: "8-101", selectedCheckinId: null });
  });
});

describe("resolveSelectedCheckin (FR-009／TP-006)", () => {
  const checkins = [{ id: 1 }, { id: 2 }];

  it("reports no target when nothing is selected", () => {
    expect(resolveSelectedCheckin(null, checkins, false)).toEqual({ status: "none" });
  });

  it("finds a loaded selection, waits for later pages, and flags a vanished one", () => {
    expect(resolveSelectedCheckin(2, checkins, false)).toEqual({
      status: "loaded",
      checkin: { id: 2 },
    });
    expect(resolveSelectedCheckin(9, checkins, true)).toEqual({ status: "pending" });
    expect(resolveSelectedCheckin(9, checkins, false)).toEqual({ status: "missing" });
  });
});

describe("canSubmitComment (FR-010)", () => {
  it("blocks empty or whitespace-only content", () => {
    expect(canSubmitComment("")).toBe(false);
    expect(canSubmitComment("  \n\t ")).toBe(false);
  });

  it("allows up to 5000 characters after trimming and blocks 5001", () => {
    expect(canSubmitComment("a".repeat(4999))).toBe(true);
    expect(canSubmitComment(`  ${"a".repeat(5000)}  `)).toBe(true);
    expect(canSubmitComment("a".repeat(5001))).toBe(false);
  });

  it("counts surrogate-pair emojis consistently with UTF-16 code units (TP-012)", () => {
    expect(canSubmitComment("🌱".repeat(2500))).toBe(true);
    expect(canSubmitComment(`${"🌱".repeat(2500)}a`)).toBe(false);
  });
});

describe("submissionId lifecycle (FR-014／TP-016／TP-036)", () => {
  const ids = ["id-1", "id-2", "id-3"];
  const factory = () => {
    let index = 0;
    return () => ids[index++] ?? "id-x";
  };
  const target = commentTargetKey(100, 55);

  it("retries a failed send with the same submission id", () => {
    const createId = factory();
    const opened = openSubmission(createId);
    const first = prepareSubmission(opened, "加油", target, createId);
    const retry = prepareSubmission(first, "加油 ", target, createId);
    expect(first.submissionId).toBe("id-1");
    expect(retry.submissionId).toBe("id-1");
  });

  it("uses a new id once the content or the target changes after an attempt", () => {
    const createId = factory();
    const first = prepareSubmission(openSubmission(createId), "加油", target, createId);
    const edited = prepareSubmission(first, "加油！", target, createId);
    expect(edited.submissionId).toBe("id-2");
    const retargeted = prepareSubmission(edited, "加油！", commentTargetKey(100, null), createId);
    expect(retargeted.submissionId).toBe("id-3");
  });

  it("starts a fresh submission after success so the same text can be sent again", () => {
    const createId = factory();
    const first = prepareSubmission(openSubmission(createId), "加油", target, createId);
    const next = prepareSubmission(rotateSubmission(createId), "加油", target, createId);
    expect(first.submissionId).toBe("id-1");
    expect(next.submissionId).toBe("id-2");
  });
});

describe("progressDisplay (FR-019)", () => {
  it("rounds the detail-page percentage like the practice detail page", () => {
    expect(progressDisplay(66.67)).toEqual({ percent: 67, barWidth: 67 });
  });

  it("keeps the real percentage text above 100% while capping the bar", () => {
    expect(progressDisplay(137.4)).toEqual({ percent: 137, barWidth: 100 });
  });
});

describe("practiceGroupOptionLabels (FR-027)", () => {
  it("adds the period only to options whose titles collide", () => {
    expect(
      practiceGroupOptionLabels([
        { key: "template:1", title: "晨間書寫", startDate: "2026-11-01", endDate: "2026-11-14" },
        { key: "template:2", title: "晨間書寫", startDate: "2026-11-01", endDate: "2026-11-28" },
        { key: "practice:9", title: "每日運動", startDate: "2026-11-03", endDate: "2026-11-30" },
      ])
    ).toEqual([
      { key: "template:1", label: "晨間書寫", period: "2026/11/01～2026/11/14" },
      { key: "template:2", label: "晨間書寫", period: "2026/11/01～2026/11/28" },
      { key: "practice:9", label: "每日運動", period: null },
    ]);
  });
});
