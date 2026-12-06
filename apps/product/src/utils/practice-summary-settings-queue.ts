import type { PracticeSummarySettings, PracticeSummarySettingsPatch } from "@daodao/api";

interface SummarySettingsQueueOptions {
  initial: PracticeSummarySettings;
  save: (patch: PracticeSummarySettingsPatch) => Promise<PracticeSummarySettings>;
  onChange: (settings: PracticeSummarySettings) => void;
}

interface PendingSettingsChange {
  patch: PracticeSummarySettingsPatch;
  optimistic: boolean;
}

/**
 * Serializes sharing writes while rendering confirmed settings plus pending choices.
 * A completed request replaces only the confirmed base; newer choices stay visible.
 * Failed writes remove their own pending patch without restoring stale snapshots.
 */
export function createSummarySettingsQueue({
  initial,
  save,
  onChange,
}: SummarySettingsQueueOptions) {
  let confirmed = initial;
  let pending: PendingSettingsChange[] = [];
  let tail = Promise.resolve();

  const publish = () => {
    let visible = confirmed;
    for (const change of pending) {
      if (change.optimistic) visible = { ...visible, ...change.patch };
    }
    onChange(visible);
  };

  return {
    enqueue(patch: PracticeSummarySettingsPatch, options?: { optimistic?: boolean }) {
      const change = { patch, optimistic: options?.optimistic !== false };
      pending = [...pending, change];
      publish();
      const request = tail.then(async () => {
        try {
          const saved = await save(patch);
          confirmed = saved;
          return saved;
        } finally {
          pending = pending.filter((item) => item !== change);
          publish();
        }
      });
      // Keep the queue alive after a failed write; callers still receive the rejection.
      tail = request.then(
        () => undefined,
        () => undefined
      );
      return request;
    },
  };
}
