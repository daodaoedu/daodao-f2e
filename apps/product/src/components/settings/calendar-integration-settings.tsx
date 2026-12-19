"use client";

import { authorizeGoogleCalendar, changeGoogleCalendar, useGoogleCalendar } from "@daodao/api";
import { GoogleFilledSvg } from "@daodao/assets";
import { getEnv } from "@daodao/config";
import { useLocale, useTranslations } from "@daodao/i18n";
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
import { CalendarDays, CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";

export function CalendarIntegrationSettings() {
  const t = useTranslations("app_product");
  const locale = useLocale();
  const websiteUrl = getEnv("NEXT_PUBLIC_WEBSITE_URL", "") || "https://daodao.so";
  const termsOfServiceUrl = getTermsUrl(websiteUrl, locale, "service");
  const privacyPolicyUrl = getTermsUrl(websiteUrl, locale, "privacy-policy");

  const { data: state, error, refresh } = useGoogleCalendar();
  const [saving, setSaving] = useState(false);
  const [failedChange, setFailedChange] = useState<
    Parameters<typeof changeGoogleCalendar>[0] | null
  >(null);
  const [authorizationFailed, setAuthorizationFailed] = useState(false);
  const [disconnectConfirmOpen, setDisconnectConfirmOpen] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("calendar")) return;
    setAuthorizationFailed(url.searchParams.get("calendar") === "error");
    url.searchParams.delete("calendar");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  if (error)
    return (
      <div role="alert">
        {t("calendar_calendar_unavailable")}{" "}
        <Button variant="outline" onClick={() => void refresh()}>
          {t("calendar_retry")}
        </Button>
      </div>
    );
  if (!state) return <output>{t("loading")}</output>;

  const {
    linked: isConnected,
    enabled: autoSync,
    email: connectedGoogleAccount,
    calendars,
  } = state;
  const expired = state.status === "reauth";
  const selected = calendars.find((item) => item.id === state.calendarId);
  const calendarUnavailable = isConnected && !expired && !selected;

  const handleConnection = () => {
    if (isConnected && !expired) {
      setDisconnectConfirmOpen(true);
      return;
    }
    setConsentAccepted(false);
    setAuthorizationFailed(false);
    setConsentOpen(true);
  };

  const handleConsent = async () => {
    if (!consentAccepted || saving) return;
    setConsentOpen(false);
    setSaving(true);
    try {
      window.location.assign(await authorizeGoogleCalendar());
    } catch {
      setAuthorizationFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const save = async (change: Parameters<typeof changeGoogleCalendar>[0]) => {
    if (saving) return;
    setSaving(true);
    setFailedChange(null);
    setAuthorizationFailed(false);
    try {
      await changeGoogleCalendar(change);
    } catch {
      setFailedChange(change);
    } finally {
      await refresh();
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 pb-8">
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
                  className="size-4 shrink-0 text-[#287A52]"
                  role="img"
                  aria-label={t("calendar_google_connected")}
                />
              )}
            </div>
            {isConnected ? (
              <p className="mt-0.5 break-all text-sm text-text-gray">{connectedGoogleAccount}</p>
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
            disabled={saving}
            className={cn("shrink-0", isConnected && "border-bg-gray")}
          >
            {expired
              ? t("calendar_reconnect_action")
              : isConnected && t("calendar_google_disconnect")}
            {!expired && !isConnected && t("calendar_google_connect")}
          </Button>
        </div>
      </section>

      {(expired ||
        state.status === "failed" ||
        authorizationFailed ||
        calendarUnavailable ||
        failedChange) && (
        <div
          role="alert"
          className="rounded-2xl border border-logo-orange/40 bg-white p-4 text-sm text-text-dark"
        >
          {!authorizationFailed && (expired || state.status === "failed") && (
            <p>{expired ? t("calendar_auth_expired") : t("calendar_sync_failed")}</p>
          )}
          {failedChange && <p>{t("operation_failed_retry")}</p>}
          {authorizationFailed && <p>{t("calendar_authorization_failed")}</p>}
          {calendarUnavailable && <p className="mt-1">{t("calendar_calendar_unavailable")}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() => {
                if (expired || authorizationFailed) handleConnection();
                else if (failedChange === "disconnect") setDisconnectConfirmOpen(true);
                else if (failedChange) void save(failedChange);
                else if (state.status === "failed") void save("retry");
                else void refresh();
              }}
            >
              {expired ? t("calendar_reconnect_action") : t("calendar_retry")}
            </Button>
            {expired && (
              <Button
                disabled={saving}
                size="sm"
                variant="ghost"
                onClick={() => setDisconnectConfirmOpen(true)}
              >
                {t("calendar_google_disconnect")}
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
            onCheckedChange={(enabled) => void save({ enabled })}
            disabled={saving || !isConnected || expired}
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
            value={selected?.id ?? ""}
            onValueChange={(value) => void save({ calendarId: value })}
            disabled={saving || !isConnected || expired || !calendars.length}
          >
            <SelectTrigger id="calendar-target" className="max-w-md">
              <SelectValue placeholder={!isConnected ? t("calendar_target_primary") : "—"} />
            </SelectTrigger>
            <SelectContent position="popper" className="w-[var(--radix-select-trigger-width)]">
              {calendars.map((item) => (
                <SelectItem className="break-all" key={item.id} value={item.id}>
                  {item.primary ? t("calendar_target_primary") : item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isConnected && (
            <p className="mt-2 text-xs leading-relaxed text-text-gray">{t("calendar_move_hint")}</p>
          )}
        </div>
      </section>

      {isConnected &&
        !expired &&
        !calendarUnavailable &&
        !failedChange &&
        state.status !== "failed" && (
          <output aria-live="polite" className="text-sm leading-relaxed text-text-dark">
            {!autoSync && t("calendar_sync_paused")}

            {autoSync &&
              t(state.status === "pending" ? "calendar_sync_busy" : "calendar_sync_ready")}
          </output>
        )}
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
              className="w-24 rounded-full"
              onClick={() => setDisconnectConfirmOpen(false)}
            >
              {t("calendar_cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              animation="none"
              className="w-24 rounded-full"
              onClick={() => {
                void save("disconnect");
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
              <span>{t("calendar_google_consent_title")}</span>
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
              aria-label={t("calendar_google_permission")}
              className="mt-0.5"
            />
            <DialogDescription asChild>
              <span className="text-text-dark">{t("calendar_google_permission")}</span>
            </DialogDescription>
          </label>

          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              animation="none"
              className="min-w-32 rounded-full"
              disabled={!consentAccepted || saving}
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
    </div>
  );
}
