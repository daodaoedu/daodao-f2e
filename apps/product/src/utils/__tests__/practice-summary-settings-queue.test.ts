import type { PracticeSummarySettings, PracticeSummarySettingsPatch } from "@daodao/api";
import { describe, expect, it, vi } from "vitest";
import { createSummarySettingsQueue } from "../practice-summary-settings-queue";

const initial: PracticeSummarySettings = {
  summaryPublic: false,
  hiddenPhotoCheckinIds: [],
  hiddenNoteCheckinIds: [],
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function setup() {
  const requests: ReturnType<typeof deferred<PracticeSummarySettings>>[] = [];
  const sent: PracticeSummarySettingsPatch[] = [];
  let visible = initial;
  const queue = createSummarySettingsQueue({
    initial,
    save: (patch) => {
      const request = deferred<PracticeSummarySettings>();
      requests.push(request);
      sent.push(patch);
      return request.promise;
    },
    onChange: (settings) => {
      visible = settings;
    },
  });
  return { queue, requests, sent, visible: () => visible };
}

// Separate controls may be used before an earlier settings request finishes.
// A response must preserve the user's newer choices until their own request settles.
describe("summary settings queue", () => {
  it("keeps newer photo choices visible when an earlier note save succeeds", async () => {
    const state = setup();
    const first = state.queue.enqueue({ hiddenNoteCheckinIds: [1] });
    const second = state.queue.enqueue({ hiddenPhotoCheckinIds: [2] });
    await Promise.resolve();
    expect(state.sent).toEqual([{ hiddenNoteCheckinIds: [1] }]);
    state.requests[0]?.resolve({ ...initial, hiddenNoteCheckinIds: [1] });
    await first;
    expect(state.visible()).toEqual({
      ...initial,
      hiddenNoteCheckinIds: [1],
      hiddenPhotoCheckinIds: [2],
    });
    await vi.waitFor(() => expect(state.requests).toHaveLength(2));
    state.requests[1]?.resolve({
      ...initial,
      hiddenNoteCheckinIds: [1],
      hiddenPhotoCheckinIds: [2],
    });
    await second;
  });

  it("keeps a later choice visible when the earlier save fails, and still sends it", async () => {
    const state = setup();
    const first = state.queue.enqueue({ hiddenNoteCheckinIds: [1] });
    const failed = first.catch(() => undefined);
    const second = state.queue.enqueue({ hiddenPhotoCheckinIds: [2] });
    await Promise.resolve();
    state.requests[0]?.reject(new Error("offline"));
    await failed;
    expect(state.visible()).toEqual({ ...initial, hiddenPhotoCheckinIds: [2] });
    await vi.waitFor(() => expect(state.requests).toHaveLength(2));
    state.requests[1]?.resolve({ ...initial, hiddenPhotoCheckinIds: [2] });
    await second;
    expect(state.visible()).toEqual({ ...initial, hiddenPhotoCheckinIds: [2] });
  });

  it("rolls back only the failed last change and keeps the earlier saved change", async () => {
    const state = setup();
    const first = state.queue.enqueue({ hiddenNoteCheckinIds: [1] });
    const second = state.queue.enqueue({ hiddenPhotoCheckinIds: [2] });
    const failed = second.catch(() => undefined);
    await Promise.resolve();
    state.requests[0]?.resolve({ ...initial, hiddenNoteCheckinIds: [1] });
    await first;
    await vi.waitFor(() => expect(state.requests).toHaveLength(2));
    state.requests[1]?.reject(new Error("offline"));
    await failed;
    expect(state.visible()).toEqual({ ...initial, hiddenNoteCheckinIds: [1] });
  });

  it("preserves the latest replacement of the same list while the first response arrives", async () => {
    const state = setup();
    const first = state.queue.enqueue({ hiddenNoteCheckinIds: [1] });
    const second = state.queue.enqueue({ hiddenNoteCheckinIds: [1, 2] });
    await Promise.resolve();
    state.requests[0]?.resolve({ ...initial, hiddenNoteCheckinIds: [1] });
    await first;
    expect(state.visible().hiddenNoteCheckinIds).toEqual([1, 2]);
    await vi.waitFor(() => expect(state.requests).toHaveLength(2));
    state.requests[1]?.resolve({ ...initial, hiddenNoteCheckinIds: [1, 2] });
    await second;
  });

  it("does not publish early and keeps later hidden choices when publication completes", async () => {
    const state = setup();
    const publication = state.queue.enqueue({ summaryPublic: true }, { optimistic: false });
    expect(state.visible().summaryPublic).toBe(false);
    const hidden = state.queue.enqueue({ hiddenNoteCheckinIds: [1] });
    await Promise.resolve();
    state.requests[0]?.resolve({ ...initial, summaryPublic: true });
    await publication;
    expect(state.visible()).toEqual({ ...initial, summaryPublic: true, hiddenNoteCheckinIds: [1] });
    await vi.waitFor(() => expect(state.requests).toHaveLength(2));
    state.requests[1]?.reject(new Error("offline"));
    await expect(hidden).rejects.toThrow("offline");
    expect(state.visible()).toEqual({ ...initial, summaryPublic: true });
  });

  it("never resurrects failed settings after another pending save also fails", async () => {
    const state = setup();
    const first = state.queue.enqueue({ hiddenNoteCheckinIds: [1] });
    const firstFailure = first.catch(() => undefined);
    const second = state.queue.enqueue({ hiddenPhotoCheckinIds: [2] });
    const secondFailure = second.catch(() => undefined);
    await Promise.resolve();
    state.requests[0]?.reject(new Error("offline"));
    await firstFailure;
    await vi.waitFor(() => expect(state.requests).toHaveLength(2));
    state.requests[1]?.reject(new Error("offline"));
    await secondFailure;
    expect(state.visible()).toEqual(initial);
  });
});
