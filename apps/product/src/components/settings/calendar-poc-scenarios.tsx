"use client";

import { useLocale, useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@daodao/ui/components/select";
import { isAfter } from "date-fns";
import { type Dispatch, useState } from "react";
import { CalendarPocFailure, CalendarPocStatus } from "@/constants/calendar-poc";
import type {
  CalendarPocActionType,
  CalendarPocSessionType,
  CalendarPocStateType,
} from "./calendar-poc-model";

type CalendarPocScenariosProps = {
  state: CalendarPocStateType;
  dispatch: Dispatch<CalendarPocActionType>;
  ready: boolean;
  failNextAuthorization: boolean;
  onFailNextAuthorization: (fail: boolean) => void;
  onReset: () => void;
};

export function CalendarPocScenarios({
  state,
  dispatch,
  ready,
  failNextAuthorization,
  onFailNextAuthorization,
  onReset,
}: CalendarPocScenariosProps) {
  const t = useTranslations("app_product");
  const locale = useLocale();
  const [displayZone, setDisplayZone] = useState("Asia/Taipei");
  const eventTime = (session: CalendarPocSessionType, timeZone = session.timeZone) => {
    if (session.start === null || session.end === null) return t("calendar_demo_no_time");
    const formatter = new Intl.DateTimeFormat(locale, {
      timeZone,
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return `${formatter.format(session.start)} – ${formatter.format(session.end)}`;
  };
  const sourceStatus = (session: CalendarPocSessionType) => {
    if (session.deleted) return t("calendar_demo_deleted");
    if (session.cancelled) return t("calendar_demo_cancelled");
    if (!session.joined) return t("calendar_demo_not_joined");
    if (session.end === null) return t("calendar_demo_no_time");
    if (!isAfter(session.end, Date.now())) return t("calendar_demo_ended");
    return t("calendar_demo_joined");
  };
  const busy =
    state.status === CalendarPocStatus.syncing || state.status === CalendarPocStatus.retrying;
  const ownEvents = state.events.filter((e) => e.account === state.account);
  return (
    <details className="rounded-2xl border border-dashed border-bg-gray bg-white text-text-dark">
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium focus-visible:outline-logo-cyan">
        {t("calendar_demo_scenarios")}
      </summary>
      {ready && (
        <div className="space-y-5 border-t border-bg-gray p-4 text-sm">
          <p className="text-xs leading-relaxed text-text-gray">{t("calendar_demo_description")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={
                !state.connected ||
                !state.autoSync ||
                busy ||
                state.status === CalendarPocStatus.expired
              }
              onClick={() => dispatch({ type: "retry" })}
            >
              {t("calendar_demo_sync_again")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!state.connected}
              onClick={() => dispatch({ type: "expire" })}
            >
              {t("calendar_demo_revoke")}
            </Button>
            <Button variant="ghost" size="sm" onClick={onReset}>
              {t("calendar_demo_reset")}
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="calendar-demo-failure" className="mb-2 block">
                {t("calendar_demo_service")}
              </label>
              <Select
                value={state.failure}
                onValueChange={(value) =>
                  dispatch({ type: "failure", failure: value as CalendarPocStateType["failure"] })
                }
              >
                <SelectTrigger id="calendar-demo-failure">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(CalendarPocFailure).map((value) => (
                    <SelectItem key={value} value={value}>
                      {t(`calendar_demo_failure_${value}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="calendar-demo-auth" className="mb-2 block">
                {t("calendar_demo_auth")}
              </label>
              <Select
                value={failNextAuthorization ? "fail" : "success"}
                onValueChange={(value) => onFailNextAuthorization(value === "fail")}
              >
                <SelectTrigger id="calendar-demo-auth">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="success">{t("calendar_demo_auth_success")}</SelectItem>
                  <SelectItem value="fail">{t("calendar_demo_auth_fail")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <section className="space-y-3" aria-label={t("calendar_demo_source")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">{t("calendar_demo_source")}</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => dispatch({ type: "add", now: Date.now() })}
              >
                {t("calendar_demo_add")}
              </Button>
            </div>
            {state.sessions.map((session) => (
              <div key={session.id} className="rounded-xl border border-bg-gray p-3">
                <p className="font-medium">{t(session.titleKey)}</p>
                <p className="mt-1 text-xs text-text-gray">
                  {sourceStatus(session)} · {eventTime(session)}
                </p>
                {session.start !== null && (
                  <p className="mt-1 text-xs text-text-gray">{session.timeZone}</p>
                )}
                {session.end !== null &&
                  isAfter(session.end, Date.now()) &&
                  session.joined &&
                  !session.deleted &&
                  !session.cancelled && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button
                        variant="light"
                        size="sm"
                        onClick={() => dispatch({ type: "change", id: session.id })}
                      >
                        {t("calendar_demo_reschedule")}
                      </Button>
                      <Button
                        variant="light"
                        size="sm"
                        onClick={() => dispatch({ type: "cancel", id: session.id })}
                      >
                        {t("calendar_demo_cancel")}
                      </Button>
                      <Button
                        variant="light"
                        size="sm"
                        onClick={() => dispatch({ type: "delete", id: session.id })}
                      >
                        {t("calendar_demo_delete")}
                      </Button>
                      <Button
                        variant="light"
                        size="sm"
                        onClick={() => dispatch({ type: "leave", id: session.id })}
                      >
                        {t("calendar_demo_leave")}
                      </Button>
                    </div>
                  )}
              </div>
            ))}
          </section>
          <section className="space-y-3" aria-label={t("calendar_demo_google")}>
            <h3 className="font-semibold">{t("calendar_demo_google")}</h3>
            <p className="text-xs text-text-gray">{t("calendar_demo_google_hint")}</p>
            <label htmlFor="calendar-demo-zone" className="block">
              {t("calendar_demo_zone")}
            </label>
            <Select value={displayZone} onValueChange={setDisplayZone}>
              <SelectTrigger id="calendar-demo-zone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Asia/Taipei">Asia/Taipei</SelectItem>
                <SelectItem value="America/Los_Angeles">America/Los_Angeles</SelectItem>
              </SelectContent>
            </Select>
            {ownEvents.length === 0 && <p>{t("calendar_demo_empty")}</p>}
            {ownEvents.map((event) => (
              <div key={event.id} className="space-y-1 rounded-xl border border-bg-gray p-3">
                <p className="font-medium">
                  {event.manuallyEdited
                    ? t("calendar_demo_edited_title")
                    : t(event.session.titleKey)}
                </p>
                <p className="text-xs text-text-gray">
                  {t(
                    event.calendar === "primary"
                      ? "calendar_target_primary"
                      : "calendar_target_coaching"
                  )}{" "}
                  · {eventTime(event.session, displayZone)}
                </p>
                <p className="text-xs text-text-gray">
                  {event.session.location} · {t("calendar_demo_source_zone")}:{" "}
                  {event.session.timeZone}
                </p>
                <div className="flex flex-wrap gap-3 text-xs">
                  <a
                    className="text-logo-cyan underline"
                    href={event.session.meetingUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("calendar_demo_meeting_link")}
                  </a>
                  <a
                    className="text-logo-cyan underline"
                    href={event.session.activityUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("calendar_demo_activity_link")}
                  </a>
                </div>
                {event.session.end !== null && isAfter(event.session.end, Date.now()) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => dispatch({ type: "google-edit", id: event.id })}
                  >
                    {t("calendar_demo_edit_google")}
                  </Button>
                )}
              </div>
            ))}
          </section>
        </div>
      )}
    </details>
  );
}
