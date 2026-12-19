"use client";

import { getAnonymousPersonaPrompt, getAnonymousPractices, useUserPractices } from "@daodao/api";
import { ArrowRightOutlineSvg, BookSvg, ExperimentSvg, FlagSvg, NoteSvg } from "@daodao/assets";
import { useAuth } from "@daodao/auth";
import { useLocale, useTranslations } from "@daodao/i18n";
import { Badge } from "@daodao/ui/components/badge";
import { Button } from "@daodao/ui/components/button";
import { Checkbox } from "@daodao/ui/components/checkbox";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { cn } from "@daodao/ui/lib/utils";
import type { ElementType } from "react";
import { useId, useMemo, useState } from "react";
import useSWR, { SWRConfig } from "swr";
import { PersonaProfileMe } from "@/components/persona/persona-profile-me";
import { PersonaProfileUser } from "@/components/persona/persona-profile-user";
import type { PracticeStatus } from "@/constants/practice-status";
import {
  mapPracticeStatusToTaskStatus,
  TaskStatus,
  type TaskStatus as TaskStatusType,
} from "@/constants/task-status";
import { minePracticeStatus } from "@/utils/mine-filter";
import { RandomPracticesSection } from "../shared/random-practices-section";

type TabType = "practices" | "plans" | "ideas" | "persona";

interface PracticeItem {
  id: string;
  status: TaskStatusType;
  title: string;
  description: string;
  tags: string[];
}

interface PracticeSectionProps {
  /**
   * 用戶 ID，如果提供則獲取該用戶的實踐，否則獲取當前登入用戶的實踐
   */
  userId: string;
  anonymous?: boolean;
}

interface Tab {
  id: TabType;
  label: string;
  mobileLabel?: string;
  disabled?: boolean;
  Icon: ElementType;
}

/**
 * 「主題實踐」區塊組件
 */
export function PracticeSection({ userId, anonymous }: PracticeSectionProps) {
  if (anonymous) {
    // Discard this snapshot on exit, including when re-entering preview for the same user.
    return (
      <SWRConfig key={userId} value={{ provider: () => new Map() }}>
        <AnonymousPractices userId={userId} />
      </SWRConfig>
    );
  }
  return <MemberPractices key={userId} userId={userId} />;
}

function MemberPractices({ userId }: { userId: string }) {
  const { user } = useAuth();
  const { data, isLoading, error } = useUserPractices(userId, { status: "all" });
  return (
    <PracticeList
      userId={userId}
      isOwnData={user?.id === userId}
      items={data?.data}
      isLoading={isLoading}
      error={error}
    />
  );
}

function AnonymousPractices({ userId }: { userId: string }) {
  const { data, isLoading, error } = useSWR(["anonymous-practices", userId], () =>
    getAnonymousPractices(userId)
  );
  return (
    <PracticeList
      anonymous
      userId={userId}
      isOwnData={false}
      items={data}
      isLoading={isLoading}
      error={error}
    />
  );
}

function AnonymousPersona({ userId }: { userId: string }) {
  const t = useTranslations("persona");
  const locale = useLocale() === "en" ? "en" : "zh-TW";
  const [exclude, setExclude] = useState<number>();
  const { data, isLoading, error } = useSWR(["anonymous-prompt", userId, locale, exclude], () =>
    getAnonymousPersonaPrompt(userId, locale, exclude)
  );
  if (isLoading) return <p>{t("userProfile.loading")}</p>;
  if (error) return <p role="alert">{t("myProfile.loadError")}</p>;
  if (!data) return <p>{t("userProfile.noAnswer")}</p>;
  return (
    <div className="space-y-3">
      <p>{data.prompt}</p>
      <p className="text-sm text-[var(--muted)]">{t("unansweredHint")}</p>
      <Button
        type="button"
        variant="ghost"
        className="text-[var(--accent)]"
        onClick={() => setExclude(data.id)}
      >
        {t("userProfile.switchQuestion")}
      </Button>
    </div>
  );
}

interface PracticeListProps extends PracticeSectionProps {
  isOwnData: boolean;
  items?: Awaited<ReturnType<typeof getAnonymousPractices>>;
  isLoading: boolean;
  error: unknown;
}

function PracticeList({
  userId,
  anonymous,
  isOwnData,
  items,
  isLoading,
  error,
}: PracticeListProps) {
  const t = useTranslations("app_product");
  const dashboardT = useTranslations("dashboard");
  const [activeTab, setActiveTab] = useState<TabType>("practices");
  const [includeCompleted, setIncludeCompleted] = useState(true);
  const filterId = useId();

  // 將 API 資料轉換為組件需要的格式
  const practices: PracticeItem[] = useMemo(() => {
    if (!items) {
      return [];
    }

    return items.map((practice) => ({
      id: practice.id,
      // 燈塔場次實踐依自身期間顯示，不顯示草稿（daodao#544）
      status: mapPracticeStatusToTaskStatus(
        (minePracticeStatus({ ...practice, status: practice.status as PracticeStatus }).status ??
          practice.status) as PracticeStatus
      ),
      title: practice.title,
      description: practice.practiceAction || "",
      tags: practice.tags || [],
    }));
  }, [items]);

  const personaT = useTranslations("persona");
  const tabs: Tab[] = [
    { id: "practices", label: t("practice_section_title"), Icon: ExperimentSvg },
    {
      id: "persona",
      label: personaT("tabLabel"),
      mobileLabel: personaT("tabLabelShort"),
      Icon: BookSvg,
    },
    { id: "plans", label: t("practice_tab_plans"), disabled: true, Icon: FlagSvg },
    { id: "ideas", label: t("practice_tab_ideas"), disabled: true, Icon: NoteSvg },
  ];

  const getStatusBadge = (status: PracticeItem["status"]) => {
    switch (status) {
      case TaskStatus.draft:
        return (
          <Badge variant="gray" size="sm">
            {dashboardT("filter_draft")}
          </Badge>
        );
      case TaskStatus.notStarted:
        return (
          <Badge variant="gray" size="sm">
            {dashboardT("filter_not_started")}
          </Badge>
        );
      case TaskStatus.inProgress:
        return (
          <Badge variant="outline-logo" size="sm">
            {dashboardT("filter_in_progress")}
          </Badge>
        );
      case TaskStatus.completed:
        return (
          <Badge variant="default" size="sm">
            {dashboardT("filter_completed")}
          </Badge>
        );
      default:
        return (
          <Badge variant="gray" size="sm">
            {t("practice_status_unknown")}
          </Badge>
        );
    }
  };

  const filteredPractices = includeCompleted
    ? practices
    : practices.filter((p) => p.status !== TaskStatus.completed);

  const renderSubNavigation = () => {
    return (
      <div className="mb-5 grid grid-cols-4 gap-1">
        {tabs.map(({ Icon, ...tab }) => (
          <Button
            key={tab.id}
            variant="ghost"
            onClick={() => setActiveTab(tab.id)}
            aria-pressed={activeTab === tab.id}
            className="flex min-w-0 flex-col items-center gap-0.5 p-0 h-auto whitespace-normal"
            aria-label={tab.label}
            animation="none"
            disabled={tab.disabled}
          >
            <div
              className={cn(
                "size-10 flex items-center justify-center rounded-full transition-colors",
                activeTab === tab.id
                  ? "text-[var(--accent)] bg-[var(--soft)]"
                  : "bg-[var(--surface)] text-[var(--ink)]"
              )}
            >
              <Icon className="size-6" />
            </div>
            <div
              className={cn(
                "text-xs text-[var(--ink)] leading-normal text-center",
                activeTab !== tab.id && "text-[var(--muted)]"
              )}
            >
              <span className="md:hidden">{tab.mobileLabel ?? tab.label}</span>
              <span className="hidden md:inline">{tab.label}</span>
            </div>
          </Button>
        ))}
      </div>
    );
  };

  function renderPersona() {
    if (anonymous) return <AnonymousPersona userId={userId} />;
    return isOwnData ? <PersonaProfileMe /> : <PersonaProfileUser targetUserId={userId} />;
  }

  return (
    <div className="relative">
      {/* 標題和篩選 */}
      <div className="flex flex-wrap items-center justify-between mb-6">
        <h2 className="text-lg font-medium text-[var(--ink)]">
          {activeTab === "persona" ? personaT("tabLabel") : t("practice_section_title")}
        </h2>
        {activeTab !== "persona" && practices.length > 0 && (
          <div className="flex items-center gap-2">
            <Checkbox
              id={filterId}
              checked={includeCompleted}
              onCheckedChange={(checked) => setIncludeCompleted(checked === true)}
            />
            <label
              htmlFor={filterId}
              className="text-sm text-[var(--ink)] cursor-pointer select-none"
            >
              {t("practice_include_completed")}
            </label>
          </div>
        )}
      </div>

      {/* 子導航 */}
      {renderSubNavigation()}

      {/* 內容區域 */}
      {activeTab === "persona" ? (
        renderPersona()
      ) : (
        <div className="space-y-2.5">
          {isLoading ? (
            <div className="text-center py-8 text-[var(--muted)]">{t("loading")}</div>
          ) : error ? (
            <div className="text-center py-8 text-[var(--muted)]">{t("load_failed_retry")}</div>
          ) : filteredPractices.length === 0 ? (
            isOwnData ? (
              <RandomPracticesSection compact />
            ) : (
              <div className="text-center py-8 text-[var(--muted)]">
                {activeTab === "practices" && t("practice_empty_practices")}
                {activeTab === "plans" && t("practice_empty_plans")}
                {activeTab === "ideas" && t("practice_empty_ideas")}
              </div>
            )
          ) : (
            filteredPractices.map((practice) => (
              <CustomLink
                key={practice.id}
                href={`/practices/${practice.id}`}
                className="block p-4 rounded-lg border-b border-[var(--line)] hover:shadow-sm transition-shadow bg-[var(--surface)]"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    {getStatusBadge(practice.status)}
                    <div className="flex h-fit flex-wrap gap-2">
                      {practice.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="gray" size="sm">
                          {tag}
                        </Badge>
                      ))}
                      {practice.tags.length > 2 && (
                        <span className="text-xs text-[var(--muted)] py-0.5">
                          +{practice.tags.length - 2}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-medium text-[var(--ink)] line-clamp-1 mb-1">
                        {practice.title}
                      </h3>
                      <p className="text-xs text-[var(--ink)] line-clamp-1">
                        {practice.description}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <ArrowRightOutlineSvg className="size-5 text-light-gray" />
                    </div>
                  </div>
                </div>
              </CustomLink>
            ))
          )}
        </div>
      )}
    </div>
  );
}
