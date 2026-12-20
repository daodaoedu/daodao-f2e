import { ArrowRight, CalendarDays, Info } from "lucide-react";
import { resolveActivityCardHref } from "@/constants/activity-card-href";
import styles from "./activities.module.css";
import type { IProgramme } from "./model";
import { programmeProgress } from "./programme-progress";

interface ProgrammeProps {
  locale: string;
  items: IProgramme[];
  title: string;
  id: "recent" | "past";
}

export function Programmes({ items, title, id, locale }: ProgrammeProps) {
  if (!items.length) return null;
  const english = locale === "en";
  const past = id === "past";
  const now = new Date();
  const formats: Record<string, string> = english
    ? { sync: "Live online", async: "Asynchronous", physical: "In person" }
    : { sync: "線上同步", async: "非同步", physical: "實體" };
  return (
    <section id={id}>
      <h2>{title}</h2>
      {past && (
        <p className={styles.note}>
          <Info aria-hidden size={16} />
          {english
            ? "Only sessions published to the activity page are listed here, most recent end date first."
            : "僅列出已公開至活動頁的場次，依結束日期由近到遠排列。"}
        </p>
      )}
      <ul className={past ? styles.history : styles.recent}>
        {items.map((item) => {
          const progress = past ? null : programmeProgress(item.start, item.end, now);
          const remaining = progress?.remaining;
          const href = `/${locale}${resolveActivityCardHref({ id: item.id, isJoined: false })}`;
          const format = item.format
            ?.split(",")
            .map((mode) => (Object.hasOwn(formats, mode.trim()) ? formats[mode.trim()] : mode))
            .join(english ? ", " : "、");
          const dates = (
            <span className={styles.period}>
              <CalendarDays aria-hidden size={14} />
              <time dateTime={item.start}>{item.start.replaceAll("-", "/")}</time>–
              <time dateTime={item.end}>{item.end.replaceAll("-", "/")}</time>
            </span>
          );
          const summary = (
            <div className={styles.summary}>
              <h3>{item.title}</h3>
              {item.description && <p>{item.description}</p>}
            </div>
          );
          return (
            <li key={item.id}>
              {past ? (
                <a href={href} className={styles.row}>
                  {summary}
                  <div className={styles.details}>
                    {dates}
                    {format && <span>{format}</span>}
                  </div>
                </a>
              ) : (
                <a href={href} className={styles.card} data-running={Boolean(progress?.day)}>
                  <div className={styles.line}>
                    {progress && (
                      <span className={styles.status}>
                        {remaining
                          ? english
                            ? "Starting soon"
                            : "即將開始"
                          : english
                            ? "In progress"
                            : "進行中"}
                      </span>
                    )}
                    {dates}
                  </div>
                  {summary}
                  <div className={styles.line}>
                    {progress?.day && (
                      <span>
                        {progress.day}/{progress.total} {english ? "days" : "天"}
                      </span>
                    )}
                    {remaining && (
                      <span>
                        {english
                          ? `Starts in ${remaining} ${remaining === 1 ? "day" : "days"}`
                          : `${remaining} 天後開始`}
                      </span>
                    )}
                    {format && <span>{format}</span>}
                    {!progress?.day && <ArrowRight size={18} aria-hidden />}
                  </div>
                  {progress?.day && (
                    <progress
                      className={styles.track}
                      aria-label={item.title}
                      value={progress.day}
                      max={progress.total}
                    />
                  )}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
