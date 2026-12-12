export const CalendarPocStatus = {
  idle: "idle",
  syncing: "syncing",
  retrying: "retrying",
  failed: "failed",
  expired: "expired",
} as const;

export const CalendarPocFailure = {
  none: "none",
  temporary: "temporary",
  persistent: "persistent",
  move: "move",
  list: "list",
  readonly: "readonly",
} as const;

// Accelerated timings demonstrate transitions; they are not production retry settings.
export const CalendarPocTiming = { sync: 800, retry: 1800 } as const;
