import { describe, expect, it } from "vitest";
import { CalendarPocFailure, CalendarPocStatus } from "@/constants/calendar-poc";
import { createCalendarPocState, calendarPocReducer as reduce } from "../calendar-poc-model";

const now = 1_796_900_000_000;
const tick = { type: "tick", now } as const;
const connected = () => reduce(createCalendarPocState(now, true), tick);

describe("Google Calendar FRD prototype", () => {
  it("defaults to primary with sync on only after authorization", () => {
    const initial = createCalendarPocState(now);
    expect(initial.connected).toBe(false);
    const state = reduce(initial, { type: "connect", account: initial.account });
    expect(state).toMatchObject({ connected: true, autoSync: true, calendar: "primary" });
    expect(
      reduce(state, tick)
        .events.map((e) => e.sessionId)
        .sort()
    ).toEqual(["future", "history", "ongoing"]);
  });
  it("moves future and ongoing events but preserves past history; repeated sync is idempotent", () => {
    const before = connected();
    const state = reduce(reduce(before, { type: "calendar", calendar: "coaching" }), tick);
    expect(state.result?.moved).toBe(2);
    expect(state.events.find((e) => e.sessionId === "history")?.calendar).toBe("primary");
    expect(state.events.filter((e) => e.calendar === "coaching")).toHaveLength(2);
    const repeated = reduce(reduce(state, { type: "retry" }), tick);
    expect(repeated.events).toEqual(state.events);
    expect(repeated.result).toEqual({ added: 0, moved: 0, updated: 0, removed: 0 });
  });
  it("preserves all events during pause, then reconciles new, changed and cancelled meetings", () => {
    const before = connected();
    let state = reduce(before, { type: "auto", enabled: false });
    state = reduce(state, { type: "change", id: "future" });
    state = reduce(state, { type: "cancel", id: "ongoing" });
    state = reduce(state, { type: "add", now });
    state = reduce(state, { type: "calendar", calendar: "coaching" });
    expect(reduce(state, tick).events).toEqual(before.events);
    state = reduce(reduce(state, { type: "auto", enabled: true }), tick);
    expect(state.events.some((e) => e.sessionId === "ongoing")).toBe(false);
    expect(state.events.some((e) => e.sessionId.startsWith("new-"))).toBe(true);
    expect(state.events.find((e) => e.sessionId === "future")?.session.location).toBe("線上會議");
  });
  it.each([
    "cancel",
    "delete",
    "leave",
  ] as const)("removes future events for %s and retains historical events", (type) => {
    const state = reduce(reduce(connected(), { type, id: "future" }), tick);
    expect(state.events.some((e) => e.sessionId === "future")).toBe(false);
    expect(state.events.some((e) => e.sessionId === "history")).toBe(true);
  });
  it("disconnects pending work without deleting calendar events", () => {
    const state = reduce(connected(), { type: "add", now });
    const disconnected = reduce(state, { type: "disconnect" });
    expect(reduce(disconnected, tick).events).toEqual(state.events);
    expect(disconnected).toMatchObject({
      connected: false,
      autoSync: false,
      status: CalendarPocStatus.idle,
    });
  });
  it("keeps original events when a move fails, then retries without duplicates", () => {
    const before = connected();
    let state = reduce(before, { type: "failure", failure: CalendarPocFailure.move });
    state = reduce(reduce(state, { type: "calendar", calendar: "coaching" }), tick);
    expect(state.status).toBe(CalendarPocStatus.failed);
    expect(state.events).toEqual(before.events);
    state = reduce(reduce(state, { type: "retry" }), tick);
    expect(state.result?.moved).toBe(2);
    expect(state.events).toHaveLength(3);
  });
  it("automatically recovers a transient failure", () => {
    let state = reduce(connected(), { type: "failure", failure: CalendarPocFailure.temporary });
    state = reduce(state, tick);
    expect(state.status).toBe(CalendarPocStatus.retrying);
    expect(reduce(state, tick).status).toBe(CalendarPocStatus.idle);
  });
  it("requires reauthorization after revocation, even if retry is requested", () => {
    const expired = reduce(connected(), { type: "expire" });
    expect(reduce(expired, { type: "retry" })).toEqual(expired);
    expect(reduce(expired, tick)).toEqual(expired);
    expect(reduce(expired, { type: "connect", account: expired.account }).status).toBe(
      CalendarPocStatus.syncing
    );
  });
  it("restores source fields after a manual Google edit and isolates accounts", () => {
    const before = connected();
    const event = before.events.find((e) => e.sessionId === "future");
    if (!event) throw new Error("Missing fixture");
    const edited = reduce(before, { type: "google-edit", id: event.id });
    const restored = reduce(reduce(edited, { type: "retry" }), tick);
    expect(restored.events.find((e) => e.id === event.id)?.manuallyEdited).toBe(false);
    const other = reduce(
      reduce(restored, { type: "connect", account: "learner.calendar@example.com" }),
      tick
    );
    expect(other.events.filter((e) => e.account === before.account)).toEqual(restored.events);
  });
});
