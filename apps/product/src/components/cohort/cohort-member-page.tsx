"use client";

import { setCohortExportConsent, updatePractice, useCohortMemberHome } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { useRouter } from "@daodao/i18n/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@daodao/ui/components/animate-ui/components/radix/dialog";
import { Button } from "@daodao/ui/components/button";
import { Checkbox } from "@daodao/ui/components/checkbox";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { Empty, EmptyDescription } from "@daodao/ui/components/empty";
import { Label } from "@daodao/ui/components/label";
import { Popover, PopoverContent, PopoverTrigger } from "@daodao/ui/components/popover";
import { toast } from "@daodao/ui/components/sonner";
import { Spinner } from "@daodao/ui/components/spinner";
import { useDialog } from "@daodao/ui/hooks/use-dialog";
import { LogOut, Settings } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useEffect, useState } from "react";
import { InProgressTaskCard } from "@/components/dashboard";
import { CohortErrorState } from "@/components/lighthouse/cohort-error-state";
import { HOME_TAB_PATHS } from "@/constants/home-navigation";
import { mapPracticeStatusToTaskStatus } from "@/constants/task-status";
import { useServerErrorMessage } from "@/lib/server-error/use-server-error-message";
import { CohortFeedPreview } from "./cohort-feed-preview";
import { CohortMeetingCalendar } from "./cohort-meeting-calendar";
import { CohortMemberLayout } from "./cohort-member-layout";
import { CohortQueryScope } from "./cohort-query-scope";

/** 與「我的」頁一致的預設卡片主題色 */
const DEFAULT_PRACTICE_THEME = "#FCDD84";

export function isNotMemberError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("error" in error)) return false;
  const inner = (error as { error: unknown }).error;
  return (
    typeof inner === "object" &&
    inner !== null &&
    "code" in inner &&
    (inner as { code: unknown }).code === "APP_ERROR"
  );
}

export function CohortMemberPage({ cohortId }: { cohortId: number }) {
  return (
    <CohortQueryScope>
      <CohortMemberContent cohortId={cohortId} />
    </CohortQueryScope>
  );
}

function CohortMemberContent({ cohortId }: { cohortId: number }) {
  const t = useTranslations("cohort");
  const router = useRouter();
  const { errorMessage } = useServerErrorMessage();
  const homeQuery = useCohortMemberHome(cohortId);
  const home = homeQuery.data?.data;
  const cohortPractices = home?.practices ?? [];
  const notMember = isNotMemberError(homeQuery.error);
  useEffect(() => {
    if (notMember) router.replace(HOME_TAB_PATHS.inspire);
  }, [notMember, router]);

  async function activate(id: string): Promise<boolean> {
    try {
      const response = await updatePractice(id, { status: "active", isDraft: false });
      if (response.error) {
        toast.error(
          errorMessage(response.error, t("activate_failed"), { status: response.response.status })
        );
        return false;
      }
      await homeQuery.mutate();
      toast.success(t("practice_activated"));
      return true;
    } catch {
      toast.error(t("activate_failed"));
      return false;
    }
  }

  async function setConsent(consent: boolean): Promise<boolean> {
    try {
      const response = await setCohortExportConsent(cohortId, consent);
      if (response.error) {
        toast.error(
          errorMessage(response.error, t("save_failed"), { status: response.response.status })
        );
        return false;
      }
      await homeQuery.mutate();
      return true;
    } catch {
      toast.error(t("save_failed"));
      return false;
    }
  }

  if (homeQuery.isLoading || notMember || (home && home.cohortId !== cohortId))
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner className="size-6" />
      </div>
    );
  if (homeQuery.error || homeQuery.validationError)
    return (
      <CohortErrorState
        message={t("load_failed")}
        retryLabel={t("retry")}
        onRetry={() => void homeQuery.mutate()}
      />
    );

  if (!home) return null;
  return (
    <CohortMemberView
      cohortId={cohortId}
      cohort={home}
      organizationName={home.organization.name}
      exportOptIn={home.exportOptIn}
      saveConsent={setConsent}
      practiceCount={cohortPractices.length}
      hasDrafts={cohortPractices.some((practice) => practice.status === "draft")}
    >
      {cohortPractices.map((practice) => (
        <InProgressTaskCard
          key={practice.id}
          id={practice.id}
          title={practice.title}
          description={practice.practiceAction ?? ""}
          checkInCount={practice.checkInCount ?? 0}
          progress={practice.progressPercentage ?? 0}
          messagesCount={0}
          isUnreadMessages={false}
          theme={practice.themeColor || DEFAULT_PRACTICE_THEME}
          status={mapPracticeStatusToTaskStatus(practice.status)}
          presentation="cohort"
          cohortId={cohortId}
          lastCheckInDate={practice.lastCheckinAt ?? null}
          startDate={practice.startDate ?? null}
          endDate={practice.endDate ?? null}
          onBeforeCheckIn={() => activate(practice.id)}
        />
      ))}
    </CohortMemberView>
  );
}

type MemberCohort = Pick<
  ComponentProps<typeof CohortMeetingCalendar>,
  "sessions" | "location" | "meetingUrl"
> & {
  displayName: string;
  timezone: string;
};

export function CohortMemberView({
  cohortId,
  cohort,
  organizationName,
  exportOptIn,
  saveConsent,
  practiceCount,
  hasDrafts,
  children,
  rosterHref,
}: {
  cohortId: number;
  cohort: MemberCohort;
  organizationName?: string;
  exportOptIn: boolean;
  saveConsent?: (value: boolean) => Promise<boolean>;
  practiceCount: number;
  hasDrafts?: boolean;
  children: ReactNode;
  rosterHref?: string;
}) {
  const t = useTranslations("cohort");
  const [pendingConsent, setPendingConsent] = useState<boolean | null>(null);
  const [privacySettingsOpen, setPrivacySettingsOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const { openInfoDialog } = useDialog();

  const consentValue = pendingConsent ?? exportOptIn;
  const consentDirty = pendingConsent !== null && pendingConsent !== exportOptIn;

  function contactCourseAdmin() {
    setSettingsMenuOpen(false);
    void openInfoDialog({
      title: t("exit_program_activity"),
      message: t("exit_contact_admin_message"),
      buttons: [{ label: t("exit_contact_close"), value: "close" }],
    });
  }

  return (
    <>
      <CohortMemberLayout>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-logo-cyan">{organizationName}</p>
            <h1 className="mt-1 text-lg font-bold text-text-dark">{cohort.displayName}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <CohortMeetingCalendar
              key={cohortId}
              sessions={cohort.sessions}
              sourceTimezone={cohort.timezone}
              location={cohort.location}
              meetingUrl={cohort.meetingUrl}
            />
            <Popover open={settingsMenuOpen} onOpenChange={setSettingsMenuOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9 shrink-0 text-text-dark/60"
                  aria-label={t("settings")}
                >
                  <Settings className="size-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="min-w-48">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSettingsMenuOpen(false);
                    setPrivacySettingsOpen(true);
                  }}
                  className="w-full justify-start gap-2 text-text-dark"
                >
                  <Settings className="size-4" />
                  {t("settings_privacy")}
                </Button>
                <Button
                  variant="ghost"
                  onClick={contactCourseAdmin}
                  className="w-full justify-start gap-2 text-text-dark"
                >
                  <LogOut className="size-4" />
                  {t("exit_program_activity")}
                </Button>
                {rosterHref && (
                  <Button asChild variant="ghost" className="w-full justify-start">
                    <CustomLink href={rosterHref}>{t("back_to_roster")}</CustomLink>
                  </Button>
                )}
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {/* 未同意匯出時顯示提示，提供直接管理入口 */}
          {!consentValue && (
            <Button
              variant="ghost"
              onClick={() => setPrivacySettingsOpen(true)}
              className="rounded-xl bg-white p-4 text-left text-xs text-text-dark/60 shadow-sm transition-all hover:shadow-md"
            >
              {t("export_consent_nudge")}
            </Button>
          )}
          {practiceCount === 0 && (
            <Empty className="rounded-xl bg-white shadow-sm">
              <EmptyDescription>{t("no_practices")}</EmptyDescription>
            </Empty>
          )}
          {hasDrafts && <p className="text-xs text-text-dark/45">{t("draft_editable_hint")}</p>}
          <div className="grid gap-4 md:grid-cols-2">{children}</div>
        </div>
        <CohortFeedPreview cohortId={cohortId} />
      </CohortMemberLayout>
      <Dialog
        open={privacySettingsOpen}
        onOpenChange={(open) => {
          setPrivacySettingsOpen(open);
          if (!open) setPendingConsent(null);
        }}
      >
        <DialogContent className="max-w-[420px] gap-4 rounded-[24px] p-6">
          <DialogHeader className="items-start text-left">
            <DialogTitle className="text-left text-lg font-semibold text-text-dark">
              {t("settings_privacy")}
            </DialogTitle>
            <DialogDescription className="text-left text-sm leading-relaxed text-text-dark/60">
              {t("settings_privacy_desc")}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-start gap-3">
            <Checkbox
              id="export-consent"
              disabled={!saveConsent}
              checked={consentValue}
              onCheckedChange={(checked) => setPendingConsent(checked === true)}
              className="mt-0.5"
            />
            <Label
              htmlFor="export-consent"
              className="cursor-pointer text-sm leading-relaxed text-text-dark"
            >
              {t("export_consent")}
            </Label>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPendingConsent(null);
                setPrivacySettingsOpen(false);
              }}
            >
              {t("exit_cancel")}
            </Button>
            <Button
              size="sm"
              disabled={!saveConsent || !consentDirty}
              onClick={() => {
                void saveConsent?.(consentValue).then((saved) => {
                  if (!saved) return;
                  setPendingConsent(null);
                  setPrivacySettingsOpen(false);
                });
              }}
            >
              {t("save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
