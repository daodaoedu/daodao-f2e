"use client";

import { GoogleFilledSvg } from "@daodao/assets";
import { getEnv } from "@daodao/config";
import { useLocale, useTranslations } from "@daodao/i18n";
import { getStorage, StorageEnum } from "@daodao/shared/lib/storage";
import { getTermsUrl } from "@daodao/shared/lib/terms-url";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@daodao/ui/components/animate-ui/components/radix/dialog";
import { Button } from "@daodao/ui/components/button";
import { Checkbox } from "@daodao/ui/components/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@daodao/ui/components/select";
import { Switch } from "@daodao/ui/components/switch";
import { cn } from "@daodao/ui/lib/utils";
import { ArrowLeft, CalendarDays, Check, CircleCheck, ShieldCheck } from "lucide-react";
import { useEffect, useReducer, useState } from "react";
import { CalendarPocFailure, CalendarPocStatus, CalendarPocTiming } from "@/constants/calendar-poc";
import {
  type CalendarPocStateType,
  calendarPocReducer,
  createCalendarPocState,
  isCalendarPocState,
} from "./calendar-poc-model";
import { CalendarPocScenarios } from "./calendar-poc-scenarios";

type CalendarIntegrationSettingsProps = {
  initialConnected?: boolean;
  initialGoogleAccount?: string;
  onBack?: () => void;
};

export function CalendarIntegrationSettings({
  initialConnected = false,
  initialGoogleAccount,
  onBack,
}: CalendarIntegrationSettingsProps) {
  const t = useTranslations("app_product");
  const locale = useLocale();
  const websiteUrl = getEnv("NEXT_PUBLIC_WEBSITE_URL", "") || "https://daodao.so";
  const termsOfServiceUrl = getTermsUrl(websiteUrl, locale, "service");
  const privacyPolicyUrl = getTermsUrl(websiteUrl, locale, "privacy-policy");
  const [state, dispatch] = useReducer(calendarPocReducer, undefined, () =>
    createCalendarPocState(Date.now(), initialConnected, initialGoogleAccount)
  );
  const [ready, setReady] = useState(false);
  const [authorizationFailed, setAuthorizationFailed] = useState(false);
  const [failNextAuthorization, setFailNextAuthorization] = useState(false);
  const { connected: isConnected, autoSync, calendar, account: connectedGoogleAccount } = state;
  const expired = state.status === CalendarPocStatus.expired;
  const busy =
    state.status === CalendarPocStatus.syncing || state.status === CalendarPocStatus.retrying;
  const calendarUnavailable =
    state.failure === CalendarPocFailure.list || state.failure === CalendarPocFailure.readonly;
  useEffect(() => {
    const saved = getStorage<CalendarPocStateType>(StorageEnum.CalendarIntegrationPoc).get();
    if (isCalendarPocState(saved)) dispatch({ type: "hydrate", state: saved });
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) getStorage<CalendarPocStateType>(StorageEnum.CalendarIntegrationPoc).set(state);
  }, [ready, state]);
  useEffect(() => {
    if (!ready || !isConnected || !autoSync || !busy) return;
    const timer = window.setTimeout(
      () => dispatch({ type: "tick", now: Date.now() }),
      state.status === CalendarPocStatus.retrying ? CalendarPocTiming.retry : CalendarPocTiming.sync
    );
    return () => window.clearTimeout(timer);
  }, [ready, isConnected, autoSync, busy, state.status]);
  const [disconnectConfirmOpen, setDisconnectConfirmOpen] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [googleAuthorizationStep, setGoogleAuthorizationStep] = useState<
    "account" | "permissions" | null
  >(null);
  const [selectedGoogleAccount, setSelectedGoogleAccount] = useState<string | null>(null);
  const googleAccounts = [
    {
      id: "coach",
      name: t("calendar_google_account_coach"),
      email: "coach.calendar@example.com",
      initials: "C",
    },
    {
      id: "learner",
      name: t("calendar_google_account_learner"),
      email: "learner.calendar@example.com",
      initials: "L",
    },
  ];

  const handleConnection = () => {
    if (isConnected && !expired) {
      setDisconnectConfirmOpen(true);
      return;
    }

    setConsentAccepted(false);
    setAuthorizationFailed(false);
    setSelectedGoogleAccount(null);
    setConsentOpen(true);
  };

  const handleConsent = () => {
    if (!consentAccepted) return;
    setConsentOpen(false);
    setGoogleAuthorizationStep("account");
  };

  const completeGoogleAuthorization = () => {
    if (failNextAuthorization) {
      setAuthorizationFailed(true);
      setFailNextAuthorization(false);
      setGoogleAuthorizationStep(null);
      return;
    }
    const account = googleAccounts.find(({ id }) => id === selectedGoogleAccount);
    if (!account) return;
    dispatch({ type: "connect", account: account.email });
    setAuthorizationFailed(false);
    setGoogleAuthorizationStep(null);
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 pb-8">
      {onBack && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          animation="none"
          className="-ml-2 w-fit"
          onClick={onBack}
        >
          <ArrowLeft className="size-4" />
          {t("calendar_poc_back_to_settings")}
        </Button>
      )}
      <section className="overflow-hidden rounded-2xl border border-bg-gray bg-white">
        <div className="flex items-center gap-3 px-4 py-4 sm:px-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#F1F8F7] text-logo-cyan">
            <CalendarDays className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2 className="font-semibold text-text-dark">{t("calendar_google_title")}</h2>
              {isConnected && !expired && (
                <CircleCheck
                  className="size-4 text-[#287A52]"
                  role="img"
                  aria-label={t("calendar_google_connected")}
                />
              )}
            </div>
            {isConnected ? (
              <p className="mt-0.5 truncate text-sm text-text-gray">{connectedGoogleAccount}</p>
            ) : (
              <p className="mt-0.5 text-sm text-text-gray">{t("calendar_google_disconnected")}</p>
            )}
          </div>
          <Button
            type="button"
            variant={isConnected && !expired ? "outline" : "default"}
            size="sm"
            animation="none"
            onClick={handleConnection}
            disabled={!ready}
            className={cn("shrink-0", isConnected && "border-bg-gray")}
          >
            {expired
              ? t("calendar_reconnect_action")
              : isConnected && t("calendar_google_disconnect_demo")}
            {!expired && !isConnected && t("calendar_google_connect_demo")}
          </Button>
        </div>
      </section>

      {(expired || state.status === CalendarPocStatus.failed || authorizationFailed) && (
        <div
          role="alert"
          className="rounded-2xl border border-logo-orange/40 bg-white p-4 text-sm text-text-dark"
        >
          {!authorizationFailed && (
            <p>{expired ? t("calendar_auth_expired") : t("calendar_sync_failed")}</p>
          )}
          {authorizationFailed && <p>{t("calendar_authorization_failed")}</p>}
          {calendarUnavailable && <p className="mt-1">{t("calendar_calendar_unavailable")}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (expired || authorizationFailed) handleConnection();
                else dispatch({ type: "retry" });
              }}
            >
              {expired ? t("calendar_reconnect_action") : t("calendar_retry")}
            </Button>
            {expired && (
              <Button size="sm" variant="ghost" onClick={() => setDisconnectConfirmOpen(true)}>
                {t("calendar_google_disconnect_demo")}
              </Button>
            )}
          </div>
        </div>
      )}

      <section
        className={cn("rounded-2xl border border-bg-gray bg-white", !isConnected && "opacity-60")}
      >
        <div className="flex items-start gap-3 px-4 py-4 sm:px-5">
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-text-dark">{t("calendar_auto_sync_title")}</h2>
          </div>
          <Switch
            checked={autoSync}
            onCheckedChange={(enabled) => dispatch({ type: "auto", enabled })}
            disabled={!ready || !isConnected || expired}
            aria-label={t("calendar_auto_sync_title")}
          />
        </div>

        <div className="border-t border-bg-gray px-4 py-4 sm:px-5">
          <label
            htmlFor="calendar-target"
            className="mb-2 block text-sm font-medium text-text-dark"
          >
            {t("calendar_target_title")}
          </label>
          <Select
            value={calendar}
            onValueChange={(value) => dispatch({ type: "calendar", calendar: value })}
            disabled={!ready || !isConnected || expired || calendarUnavailable}
          >
            <SelectTrigger id="calendar-target" className="max-w-md">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="primary">{t("calendar_target_primary")}</SelectItem>
              <SelectItem value="coaching">{t("calendar_target_coaching")}</SelectItem>
            </SelectContent>
          </Select>
          {isConnected && (
            <p className="mt-2 text-xs leading-relaxed text-text-gray">{t("calendar_move_hint")}</p>
          )}
        </div>
      </section>

      {isConnected && !expired && state.status !== CalendarPocStatus.failed && (
        <output aria-live="polite" className="text-sm leading-relaxed text-text-dark">
          {!autoSync && t("calendar_sync_paused")}
          {autoSync &&
            busy &&
            t(
              state.status === CalendarPocStatus.retrying
                ? "calendar_sync_retrying"
                : "calendar_sync_busy"
            )}
          {autoSync && !busy && state.result && t("calendar_sync_result", state.result)}
          {autoSync && !busy && !state.result && t("calendar_sync_ready")}
        </output>
      )}
      <CalendarPocScenarios
        state={state}
        dispatch={dispatch}
        ready={ready}
        failNextAuthorization={failNextAuthorization}
        onFailNextAuthorization={setFailNextAuthorization}
        onReset={() => {
          getStorage<CalendarPocStateType>(StorageEnum.CalendarIntegrationPoc).remove();
          dispatch({ type: "hydrate", state: createCalendarPocState(Date.now()) });
          setAuthorizationFailed(false);
          setFailNextAuthorization(false);
        }}
      />

      <Dialog open={disconnectConfirmOpen} onOpenChange={setDisconnectConfirmOpen}>
        <DialogContent
          showCloseButton={false}
          className="w-[min(480px,calc(100vw-32px))] rounded-3xl border-0 p-5 sm:p-6"
        >
          <DialogHeader className="mb-3 items-start pt-0 text-left">
            <DialogTitle className="text-left text-xl font-semibold text-text-dark">
              {t("calendar_disconnect_confirm_title")}
            </DialogTitle>
            <DialogDescription className="text-left text-sm leading-relaxed text-text-gray">
              {t("calendar_disconnect_confirm_desc")}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              animation="none"
              className="min-w-24 rounded-full"
              onClick={() => setDisconnectConfirmOpen(false)}
            >
              {t("calendar_poc_cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              animation="none"
              className="min-w-24 rounded-full"
              onClick={() => {
                dispatch({ type: "disconnect" });
                setAuthorizationFailed(false);
                setDisconnectConfirmOpen(false);
              }}
            >
              {t("calendar_disconnect_confirm_action")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={consentOpen}
        onOpenChange={(open) => {
          setConsentOpen(open);
          if (!open) setConsentAccepted(false);
        }}
      >
        <DialogContent className="w-[min(520px,calc(100vw-32px))] sm:max-w-[520px] rounded-3xl border-0 p-6 sm:p-7">
          <DialogHeader className="mb-3 items-start pt-0 text-left">
            <DialogTitle className="flex items-center gap-2 text-left text-xl font-semibold text-text-dark">
              <GoogleFilledSvg className="size-5 shrink-0" aria-hidden="true" />
              <span>{t("calendar_poc_google_consent_title")}</span>
            </DialogTitle>
          </DialogHeader>

          <label
            htmlFor="calendar-consent-agreement"
            className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#D9EEEC] bg-[#F4FAF9] p-4 text-sm leading-relaxed text-text-dark"
          >
            <Checkbox
              id="calendar-consent-agreement"
              checked={consentAccepted}
              onCheckedChange={(checked) => setConsentAccepted(checked === true)}
              aria-label={t("calendar_poc_google_permission")}
              className="mt-0.5"
            />
            <span>{t("calendar_poc_google_permission")}</span>
          </label>

          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              animation="none"
              className="min-w-32 rounded-full"
              disabled={!consentAccepted}
              onClick={handleConsent}
            >
              {t("calendar_google_sign_in")}
            </Button>
          </div>
          <p className="mt-3 text-center text-xs leading-relaxed text-text-gray">
            {t("calendar_google_terms_prefix")}{" "}
            <a
              href={termsOfServiceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-logo-cyan underline underline-offset-2"
            >
              {t("calendar_google_terms_service")}
            </a>
            {t("calendar_google_terms_and")}
            <a
              href={privacyPolicyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-logo-cyan underline underline-offset-2"
            >
              {t("calendar_google_terms_privacy")}
            </a>
          </p>
        </DialogContent>
      </Dialog>

      <Dialog
        open={googleAuthorizationStep === "account"}
        onOpenChange={(open) => !open && setGoogleAuthorizationStep(null)}
      >
        <DialogContent className="w-[min(850px,calc(100vw-32px))] max-w-none sm:max-w-none overflow-hidden rounded-2xl border border-[#DADCE0] p-0 text-[#202124] shadow-[0_12px_40px_rgba(60,64,67,0.24)]">
          <div className="flex items-center gap-2 border-b border-[#E0E0E0] px-5 py-4 sm:px-7">
            <GoogleFilledSvg className="size-5 shrink-0" aria-hidden="true" />
            <DialogTitle className="text-sm font-medium text-[#3C4043]">
              {t("calendar_google_sign_in_header")}
            </DialogTitle>
          </div>
          <p className="px-5 pt-3 text-xs text-text-gray">{t("calendar_oauth_demo")}</p>

          <div className="grid gap-6 px-5 py-6 sm:min-h-[420px] sm:grid-cols-[1fr_1fr] sm:gap-10 sm:px-8 sm:py-10">
            <div>
              <DialogHeader className="items-start pt-0 text-left">
                <h2 className="text-3xl font-normal tracking-[-0.04em] text-[#202124] sm:text-[36px]">
                  {t("calendar_google_choose_account_heading")}
                </h2>
                <DialogDescription className="mt-3 text-sm leading-relaxed text-[#5F6368]">
                  {t("calendar_google_continue_to")}{" "}
                  <span className="font-medium text-[#1A73E8]">daodao.so</span>
                </DialogDescription>
              </DialogHeader>
            </div>

            <fieldset
              aria-label={t("calendar_poc_google_account_title")}
              className="divide-y divide-[#DADCE0]"
            >
              {googleAccounts.map((account) => {
                const selected = selectedGoogleAccount === account.id;
                return (
                  <Button
                    variant="ghost"
                    animation="none"
                    key={account.id}
                    type="button"
                    onClick={() => {
                      setSelectedGoogleAccount(account.id);
                      setGoogleAuthorizationStep("permissions");
                    }}
                    className="flex h-auto w-full justify-start rounded-none gap-3 px-1 py-3 text-left hover:bg-[#F8F9FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1A73E8]"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#78909C] text-sm font-medium text-white">
                      {account.initials}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[#202124]">
                        {account.name}
                      </span>
                      <span className="block truncate text-sm text-[#5F6368]">{account.email}</span>
                    </span>
                    {selected && <Check className="size-5 text-[#1A73E8]" aria-hidden="true" />}
                  </Button>
                );
              })}
            </fieldset>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={googleAuthorizationStep === "permissions"}
        onOpenChange={(open) => !open && setGoogleAuthorizationStep(null)}
      >
        <DialogContent className="w-[min(480px,calc(100vw-32px))] rounded-3xl border-0 p-5 sm:p-6">
          <DialogHeader className="mb-3 items-start pt-0 text-left">
            <DialogTitle className="flex items-center gap-2 text-left text-xl font-semibold text-text-dark">
              <GoogleFilledSvg className="size-5 shrink-0" aria-hidden="true" />
              <span>{t("calendar_poc_google_consent_title")}</span>
            </DialogTitle>
            <DialogDescription className="text-left text-sm leading-relaxed text-text-gray">
              {t("calendar_poc_google_consent_desc")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-start gap-3 rounded-2xl border border-[#D9EEEC] bg-[#F4FAF9] p-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-logo-cyan" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-text-dark">
              {t("calendar_google_scope_demo")}
            </p>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              animation="none"
              className="min-w-24 rounded-full"
              onClick={() => setGoogleAuthorizationStep(null)}
            >
              {t("calendar_poc_cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              animation="none"
              className="min-w-32 rounded-full"
              onClick={completeGoogleAuthorization}
            >
              {t("calendar_poc_allow_demo")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
