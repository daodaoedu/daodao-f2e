import { addDays, addHours, subDays } from "date-fns";
import { CalendarPocFailure, CalendarPocStatus } from "@/constants/calendar-poc";

export type CalendarPocSessionType = {
  id: string;
  titleKey: string;
  start: number | null;
  end: number | null;
  joined: boolean;
  cancelled: boolean;
  deleted: boolean;
  location: string;
  meetingUrl: string;
  activityUrl: string;
  timeZone: string;
};
export type CalendarPocEventType = {
  id: string;
  sessionId: string;
  account: string;
  calendar: string;
  session: CalendarPocSessionType;
  manuallyEdited: boolean;
};
export type CalendarPocStateType = {
  version: 1;
  connected: boolean;
  account: string;
  autoSync: boolean;
  calendar: string;
  status: (typeof CalendarPocStatus)[keyof typeof CalendarPocStatus];
  failure: (typeof CalendarPocFailure)[keyof typeof CalendarPocFailure];
  revision: number;
  sessions: CalendarPocSessionType[];
  events: CalendarPocEventType[];
  result: { added: number; updated: number; moved: number; removed: number } | null;
};
export type CalendarPocActionType =
  | { type: "hydrate"; state: CalendarPocStateType }
  | { type: "connect"; account: string }
  | { type: "disconnect" }
  | { type: "auto"; enabled: boolean }
  | { type: "calendar"; calendar: string }
  | { type: "failure"; failure: CalendarPocStateType["failure"] }
  | { type: "expire" }
  | { type: "retry" }
  | { type: "tick"; now: number }
  | { type: "change" | "cancel" | "delete" | "leave"; id: string }
  | { type: "add"; now: number }
  | { type: "google-edit"; id: string };

export function createCalendarPocState(
  now: number,
  connected = false,
  account = "coach.calendar@example.com"
): CalendarPocStateType {
  const session = (
    id: string,
    titleKey: string,
    start: number | null,
    end: number | null
  ): CalendarPocSessionType => ({
    id,
    titleKey,
    start,
    end,
    joined: true,
    cancelled: false,
    deleted: false,
    location: "台北共學空間",
    meetingUrl: "https://meet.google.com/",
    activityUrl: "https://daodao.so/",
    timeZone: "Asia/Taipei",
  });
  const future = session(
    "future",
    "calendar_demo_future",
    +addDays(now, 2),
    +addHours(addDays(now, 2), 2)
  );
  const ongoing = session(
    "ongoing",
    "calendar_demo_ongoing",
    +addHours(now, -1),
    +addHours(now, 1)
  );
  const history = session(
    "history",
    "calendar_demo_history",
    +subDays(now, 3),
    +addHours(subDays(now, 3), 2)
  );
  const unjoined = { ...future, id: "unjoined", titleKey: "calendar_demo_unjoined", joined: false };
  const unscheduled = session("unscheduled", "calendar_demo_unscheduled", null, null);
  // A historic mock event represents an earlier sync; first connection never backfills history.
  const events: CalendarPocEventType[] = [
    {
      id: `mock:${account}:history`,
      sessionId: history.id,
      account,
      calendar: "primary",
      session: { ...history },
      manuallyEdited: false,
    },
  ];
  return {
    version: 1,
    connected,
    account,
    autoSync: connected,
    calendar: "primary",
    status: connected ? CalendarPocStatus.syncing : CalendarPocStatus.idle,
    failure: CalendarPocFailure.none,
    revision: 0,
    sessions: [future, ongoing, history, unjoined, unscheduled],
    events,
    result: null,
  };
}

export function isCalendarPocState(value: unknown): value is CalendarPocStateType {
  if (!value || typeof value !== "object") return false;
  const state = value as CalendarPocStateType;
  return (
    state.version === 1 &&
    typeof state.connected === "boolean" &&
    typeof state.autoSync === "boolean" &&
    typeof state.account === "string" &&
    ["primary", "coaching"].includes(state.calendar) &&
    Object.values(CalendarPocStatus).includes(state.status) &&
    Object.values(CalendarPocFailure).includes(state.failure) &&
    Array.isArray(state.sessions) &&
    Array.isArray(state.events)
  );
}

function queue(state: CalendarPocStateType): CalendarPocStateType {
  if (!state.connected || !state.autoSync || state.status === CalendarPocStatus.expired)
    return state;
  return {
    ...state,
    status: CalendarPocStatus.syncing,
    result: null,
    revision: state.revision + 1,
  };
}

export function reconcileCalendarPoc(
  state: CalendarPocStateType,
  now: number
): CalendarPocStateType {
  if (!state.connected || !state.autoSync || state.status === CalendarPocStatus.expired)
    return state;
  const eligible = state.sessions.filter(
    (s) =>
      s.joined &&
      !s.cancelled &&
      !s.deleted &&
      s.start !== null &&
      s.end !== null &&
      s.end > s.start &&
      s.end > now
  );
  const result = { added: 0, updated: 0, moved: 0, removed: 0 };
  // Keep other accounts and ended history untouched. Mock model contains no private Google events.
  const events = state.events.filter((event) => {
    if (event.account !== state.account || (event.session.end !== null && event.session.end <= now))
      return true;
    if (eligible.some((s) => s.id === event.sessionId)) return true;
    result.removed++;
    return false;
  });
  for (const session of eligible) {
    const index = events.findIndex(
      (e) =>
        e.account === state.account &&
        e.sessionId === session.id &&
        e.session.end !== null &&
        e.session.end > now
    );
    const previous = events[index];
    if (!previous) result.added++;
    else if (previous.calendar !== state.calendar) result.moved++;
    else if (
      previous.manuallyEdited ||
      JSON.stringify(previous.session) !== JSON.stringify(session)
    )
      result.updated++;
    const event: CalendarPocEventType = {
      id: previous?.id ?? `mock:${state.account}:${session.id}`,
      account: state.account,
      calendar: state.calendar,
      sessionId: session.id,
      session: { ...session },
      manuallyEdited: false,
    };
    if (index < 0) events.push(event);
    else events[index] = event;
  }
  return { ...state, events, result, status: CalendarPocStatus.idle };
}

export function calendarPocReducer(
  state: CalendarPocStateType,
  action: CalendarPocActionType
): CalendarPocStateType {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "connect": {
      const reconnecting = state.connected && state.account === action.account;
      return queue({
        ...state,
        account: action.account,
        connected: true,
        autoSync: reconnecting ? state.autoSync : true,
        calendar: reconnecting ? state.calendar : "primary",
        status: CalendarPocStatus.idle,
        failure: CalendarPocFailure.none,
      });
    }
    case "disconnect":
      return {
        ...state,
        connected: false,
        autoSync: false,
        status: CalendarPocStatus.idle,
        result: null,
        failure: CalendarPocFailure.none,
      };
    case "auto":
      return queue({
        ...state,
        autoSync: action.enabled,
        result: null,
        status: state.status === CalendarPocStatus.expired ? state.status : CalendarPocStatus.idle,
      });
    case "calendar":
      return queue({ ...state, calendar: action.calendar, result: null });
    case "failure":
      if (state.status === CalendarPocStatus.expired) return { ...state, failure: action.failure };
      if (
        state.connected &&
        (action.failure === CalendarPocFailure.list ||
          action.failure === CalendarPocFailure.readonly)
      )
        return {
          ...state,
          failure: action.failure,
          status: CalendarPocStatus.failed,
          result: null,
        };
      return queue({ ...state, failure: action.failure });
    case "expire":
      return { ...state, status: CalendarPocStatus.expired, result: null };
    case "retry":
      if (state.status === CalendarPocStatus.expired) return state;
      return queue({ ...state, status: CalendarPocStatus.idle, failure: CalendarPocFailure.none });
    case "tick": {
      if (
        !state.connected ||
        !state.autoSync ||
        ![CalendarPocStatus.syncing, CalendarPocStatus.retrying].some((s) => s === state.status)
      )
        return state;
      if (state.failure === CalendarPocFailure.temporary)
        return { ...state, failure: CalendarPocFailure.none, status: CalendarPocStatus.retrying };
      if (
        state.failure === CalendarPocFailure.move &&
        !state.events.some(
          (e) =>
            e.account === state.account &&
            e.calendar !== state.calendar &&
            e.session.end !== null &&
            e.session.end > action.now
        )
      )
        return reconcileCalendarPoc(state, action.now);
      if (state.failure !== CalendarPocFailure.none)
        return { ...state, status: CalendarPocStatus.failed, result: null };
      return reconcileCalendarPoc(state, action.now);
    }
    case "google-edit":
      return {
        ...state,
        events: state.events.map((e) => (e.id === action.id ? { ...e, manuallyEdited: true } : e)),
      };
    case "add": {
      const template = state.sessions[0];
      if (!template) return state;
      return queue({
        ...state,
        sessions: [
          ...state.sessions,
          {
            ...template,
            id: `new-${state.revision}-${state.sessions.length}`,
            titleKey: "calendar_demo_added",
            start: +addDays(action.now, 5),
            end: +addHours(addDays(action.now, 5), 2),
            joined: true,
            cancelled: false,
            deleted: false,
          },
        ],
      });
    }
    default:
      return queue({
        ...state,
        sessions: state.sessions.map((s) => {
          if (s.id !== action.id) return s;
          if (action.type === "cancel") return { ...s, cancelled: true };
          if (action.type === "delete") return { ...s, deleted: true };
          if (action.type === "leave") return { ...s, joined: false };
          return {
            ...s,
            start: s.start === null ? null : +addHours(s.start, 1),
            end: s.end === null ? null : +addHours(s.end, 1),
            location: "線上會議",
          };
        }),
      });
  }
}
