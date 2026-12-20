"use client";

import { getAnonymousPractices, getMemberPractices } from "@daodao/api";
import { useAuth } from "@daodao/auth";
import { useTranslations } from "@daodao/i18n";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { CalendarDays, Flag, Sprout, Users } from "lucide-react";
import { useState } from "react";
import useSWR, { SWRConfig } from "swr";
import type { PracticeStatus } from "@/constants/practice-status";
import { FilterStatus, mapPracticeStatusToTaskStatus, TaskStatus } from "@/constants/task-status";
import { applyMineFilter, buildMineFilterCounts, minePracticeStatus } from "@/utils/mine-filter";
import styles from "./practice-section.module.css";

interface PracticeSectionProps {
  userId: string;
  anonymous?: boolean;
}

export function PracticeSection({ userId, anonymous }: Readonly<PracticeSectionProps>) {
  const { user } = useAuth();
  // Drop the snapshot when switching viewers or entering/leaving public preview.
  const viewer = anonymous ? "anonymous" : user?.id;
  return (
    <SWRConfig key={JSON.stringify([userId, viewer])} value={{ provider: () => new Map() }}>
      <PracticeList userId={userId} anonymous={anonymous} />
    </SWRConfig>
  );
}

const filters = [FilterStatus.all, FilterStatus.inProgress, FilterStatus.completed] as const;

function PracticeList({ userId, anonymous }: Readonly<PracticeSectionProps>) {
  const t = useTranslations("app_product");
  const dashboard = useTranslations("dashboard");
  const [filter, setFilter] = useState<(typeof filters)[number]>(FilterStatus.all);
  const { data, isLoading, error } = useSWR(["profile-practices", userId, anonymous], () =>
    anonymous ? getAnonymousPractices(userId) : getMemberPractices(userId)
  );
  if (isLoading) return <output>{t("loading")}</output>;
  if (error) return <p role="alert">{t("load_failed_retry")}</p>;
  const items = (data ?? []).map((practice) => {
    const status = practice.status as PracticeStatus;
    return {
      ...practice,
      status: mapPracticeStatusToTaskStatus(
        minePracticeStatus({ ...practice, status }).status ?? status
      ),
    };
  });
  const counts = buildMineFilterCounts(items);
  const visible = applyMineFilter(items, filter);
  const labels = {
    [FilterStatus.all]: dashboard("filter_all"),
    [TaskStatus.draft]: dashboard("filter_draft"),
    [TaskStatus.notStarted]: dashboard("filter_not_started"),
    [TaskStatus.inProgress]: dashboard("filter_in_progress"),
    [TaskStatus.completed]: dashboard("filter_completed"),
  };
  return (
    <>
      <div className={styles.filters}>
        {filters.map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={key === filter}
            onClick={() => setFilter(key)}
          >
            {labels[key]} ({counts[key]})
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <output className={styles.empty}>{t("participation_empty")}</output>
      ) : (
        <ul className={styles.rows}>
          {visible.map((item) => {
            const practiceIcon = item.isCohortPractice ? Users : Sprout;
            const Icon = item.isChallenge ? Flag : practiceIcon;
            const period = [item.startDate, item.endDate]
              .filter(Boolean)
              .join("–")
              .replaceAll("-", "/");
            return (
              <li key={item.id}>
                <CustomLink href={`/practices/${item.id}`} className={styles.row}>
                  <div className={styles.meta}>
                    <span
                      className={item.status === TaskStatus.inProgress ? styles.active : undefined}
                    >
                      {labels[item.status]}
                    </span>
                    {period && (
                      <span>
                        <CalendarDays size={14} aria-hidden />
                        {period}
                      </span>
                    )}
                  </div>
                  <div className={styles.icon}>
                    <Icon size={20} aria-hidden />
                  </div>
                  <div>
                    <h3>{item.title}</h3>
                    {item.practiceAction && <p>{item.practiceAction}</p>}
                  </div>
                </CustomLink>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
