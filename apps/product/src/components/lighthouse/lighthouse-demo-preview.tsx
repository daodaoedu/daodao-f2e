"use client";

import { useAuth } from "@daodao/auth";
import { useTranslations } from "@daodao/i18n";
import { getStorage, StorageEnum } from "@daodao/shared";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { Input } from "@daodao/ui/components/input";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  Copy,
  Flame,
  LockKeyhole,
  MessageCircle,
  MoreVertical,
  Pencil,
  Rocket,
  Search,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { LighthouseDemoVisibilityControl } from "./lighthouse-demo-visibility";
import { useLighthouseOrganization } from "./lighthouse-organization-context";
import { LighthouseSampleCheckin } from "./lighthouse-sample-cohort";

import {
  LIGHTHOUSE_SAMPLE_SECTIONS,
  type LighthouseSampleSection,
  lighthouseSampleHref,
} from "./lighthouse-sample-paths";

const sampleInviteUrl = "https://example.com/preview/autumn-habits";

const SAMPLE = {
  cohortStart: "2026/10/07",
  cohortEnd: "2026/11/11",
  asOf: "2026/11/08",
  joined: 6,
  started: 6,
  activeThisWeek: 4,
  totalCheckins: 64,
  totalComments: 42,
  peopleToEncourage: 3,
  peopleToCelebrate: 2,
  practices: [
    {
      key: "demo_practice_walk",
      start: "2026/10/07",
      end: "2026/11/11",
      started: 3,
      checkins: 35,
      avgPeople: 3,
      avgLength: 86,
    },
    {
      key: "demo_practice_pause",
      start: "2026/10/14",
      end: "2026/11/11",
      started: 3,
      checkins: 29,
      avgPeople: 2,
      avgLength: 64,
    },
  ],
} as const;

const participants = [
  {
    name: "demo_person_1",
    practice: "demo_practice_walk",
    start: "2026/10/07",
    checkins: 14,
    comments: 7,
    views: 28,
    reactions: 4,
    status: "demo_roster_active",
  },
  {
    name: "demo_person_2",
    practice: "demo_practice_pause",
    start: "2026/10/08",
    checkins: 12,
    comments: 9,
    views: 19,
    reactions: 2,
    status: "demo_roster_active",
  },
  {
    name: "demo_person_3",
    practice: "demo_practice_walk",
    start: "2026/10/09",
    checkins: 11,
    comments: 6,
    views: 26,
    reactions: 5,
    status: "demo_roster_active",
  },
  {
    name: "demo_person_4",
    practice: "demo_practice_pause",
    start: "2026/10/10",
    checkins: 8,
    comments: 8,
    views: 11,
    reactions: 1,
    status: "demo_roster_new",
  },
  {
    name: "demo_person_5",
    practice: "demo_practice_walk",
    start: "2026/10/11",
    checkins: 10,
    comments: 7,
    views: 22,
    reactions: 3,
    status: "demo_roster_active",
  },
  {
    name: "demo_person_6",
    practice: "demo_practice_pause",
    start: "2026/10/12",
    checkins: 9,
    comments: 5,
    views: 13,
    reactions: 1,
    status: "demo_roster_new",
  },
] as const;

const focusPeople = {
  encourage: [
    {
      name: "demo_person_2",
      practice: "demo_practice_pause",
      date: "2026/10/24",
      daysSince: 15,
      messages: 1,
    },
    {
      name: "demo_person_4",
      practice: "demo_practice_pause",
      date: "2026/10/27",
      daysSince: 12,
      messages: 0,
    },
    {
      name: "demo_person_6",
      practice: "demo_practice_walk",
      date: "2026/10/20",
      daysSince: 19,
      messages: 0,
    },
  ],
  celebrate: [
    {
      name: "demo_person_1",
      practice: "demo_practice_walk",
      date: "2026/11/08",
      daysSince: 0,
      messages: 2,
    },
    {
      name: "demo_person_3",
      practice: "demo_practice_walk",
      date: "2026/11/06",
      daysSince: 2,
      messages: 1,
    },
  ],
} as const;

const HEAT_COUNTS = [
  0, 1, 2, 0, 3, 2, 1, 2, 4, 1, 0, 3, 2, 5, 1, 2, 3, 4, 2, 1, 5, 3, 2, 4, 1, 3, 5, 2,
];
const MOODS = [
  { key: "happy", count: 12 },
  { key: "good", count: 21 },
  { key: "neutral", count: 18 },
  { key: "bored", count: 5 },
  { key: "frustrated", count: 6 },
  { key: "give_up", count: 2 },
] as const;
const QR_MATRIX = [
  "11101011111",
  "10101010001",
  "11111011101",
  "00001000100",
  "10111110111",
  "10100100101",
  "11101110111",
  "00110001000",
  "11011110101",
  "10001001111",
  "11101110101",
];

function Card({
  children,
  className = "",
  title,
  description,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  description?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-3xl border border-[#DDE4E3] bg-white p-5 md:p-6 ${className}`}
    >
      {(title || description) && (
        <div>
          {title && <h2 className="text-lg font-semibold tracking-[-0.02em]">{title}</h2>}
          {description && <p className="mt-1 text-xs text-[#78928F]">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

function Metric({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <div className="flex min-h-[78px] items-center gap-3 rounded-[20px] border border-[#DDE4E3] bg-[#F0FBF9] px-5 py-4">
      {icon}
      <div>
        <p className="text-xl font-semibold leading-none text-[#0D3036]">{value}</p>
        <p className="mt-1 text-xs text-[#78928F]">{label}</p>
      </div>
    </div>
  );
}

function Stat({ label, value, amber = false }: { label: string; value: number; amber?: boolean }) {
  return (
    <div
      className={`rounded-[16px] border px-3 py-2.5 ${amber ? "border-[#F0D9B7] bg-[#FFFCF7]" : "border-[#DDE4E3] bg-white"}`}
    >
      <p className={`text-lg font-semibold ${amber ? "text-[#A95D00]" : "text-[#0D7773]"}`}>
        {value}
      </p>
      <p className="mt-0.5 text-[11px] text-[#78928F]">{label}</p>
    </div>
  );
}

function DemoSearch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative w-full max-w-sm">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="bg-white pl-9"
      />
    </div>
  );
}

export function LighthouseSampleCohort({ section }: { section: LighthouseSampleSection }) {
  const t = useTranslations("lighthouse");
  const { href } = useLighthouseOrganization();
  return (
    <>
      <div className="border-b border-[#DDE4E3] bg-white px-5 md:px-10">
        <nav
          className="mx-auto flex max-w-6xl gap-1 overflow-x-auto py-3"
          aria-label={t("cohort_navigation")}
        >
          {LIGHTHOUSE_SAMPLE_SECTIONS.map((item) => (
            <CustomLink
              key={item}
              href={href(lighthouseSampleHref(item))}
              aria-current={section === item ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-logo-cyan ${section === item ? "bg-[#0D3036] text-white" : "text-[#456B68] hover:bg-[#EDF8F6]"}`}
            >
              {t(`cohort_nav_${item}`)}
            </CustomLink>
          ))}
        </nav>
      </div>
      <header className="mx-auto w-full max-w-6xl px-5 pt-8 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CustomLink
            href={href("/lighthouse/programs")}
            className="inline-flex items-center gap-1 rounded-full border border-[#DDE4E3] bg-white px-3 py-1.5 text-xs font-medium text-[#345E5B] hover:bg-[#EDF8F6]"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            {t("cohort_back_to_programs")}
          </CustomLink>
          <LighthouseDemoVisibilityControl contextual />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold leading-[1.35] tracking-[-0.04em] md:text-3xl">
            {t("demo_sample_name")}
          </h1>
          <p className="flex items-center gap-1.5 rounded-full bg-[#FFF4D6] px-2.5 py-1 text-xs font-semibold text-[#7A6120]">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            {t("sample_read_only")}
          </p>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{t("sample_read_only_description")}</p>
      </header>
      <div className="mx-auto w-full max-w-6xl px-5 pb-8 pt-6 md:px-10">
        {section === "dashboard" && <Dashboard />}
        {section === "roster" && <Roster />}
        {section === "focus" && <Focus />}
        {section === "feed" && <Activity />}
        {section === "outcome" && <Outcomes />}
        <footer className="mt-6 border-t border-primary-lighter pt-4">
          <Button asChild variant="outline">
            <CustomLink href={href("/lighthouse/programs?create=cohort")}>
              {t("sample_create_own")}
            </CustomLink>
          </Button>
        </footer>
      </div>
    </>
  );
}

function Dashboard() {
  const t = useTranslations("lighthouse");
  const { href } = useLighthouseOrganization();
  const [practice, setPractice] = useState<string | null>(null);
  const visiblePeople = practice
    ? participants.filter((person) => person.practice === practice)
    : participants;
  const maxMood = Math.max(...MOODS.map((mood) => mood.count));
  const maxHeat = Math.max(...HEAT_COUNTS);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{t("cohort_nav_dashboard")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("sample_focus_teaser")}</p>
        </div>
        <Button asChild variant="outline">
          <CustomLink href={href(lighthouseSampleHref("focus"))}>
            {t("sample_open_focus")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </CustomLink>
        </Button>
      </header>
      <fieldset className="flex flex-wrap gap-2" aria-label={t("dashboard_practice_filter")}>
        <Button
          type="button"
          variant="outline"
          aria-pressed={!practice}
          onClick={() => setPractice(null)}
          className={`rounded-full px-4 py-2 text-sm font-medium ${!practice ? "bg-[#0D3036] text-white" : "bg-white text-[#456B68] hover:bg-[#EDF8F6]"}`}
        >
          {t("dashboard_all_practices")}
        </Button>
        {SAMPLE.practices.map(({ key }) => (
          <Button
            key={key}
            type="button"
            variant="outline"
            aria-pressed={practice === key}
            onClick={() => setPractice(practice === key ? null : key)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${practice === key ? "bg-[#0D3036] text-white" : "bg-white text-[#456B68] hover:bg-[#EDF8F6]"}`}
          >
            {t(key)}
          </Button>
        ))}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Metric
          icon={<Users className="size-5 text-[#0D7773]" aria-hidden="true" />}
          value={SAMPLE.joined}
          label={t("dashboard_enrolled")}
        />
        <Metric
          icon={<Rocket className="size-5 text-[#0D7773]" aria-hidden="true" />}
          value={SAMPLE.started}
          label={t("dashboard_activated")}
        />
        <Metric
          icon={<Flame className="size-5 text-[#0D7773]" aria-hidden="true" />}
          value={SAMPLE.activeThisWeek}
          label={t("dashboard_active_members")}
        />
      </div>

      {!practice && (
        <Card
          title={t("dashboard_practice_overview")}
          description={t("dashboard_range_summary", { from: SAMPLE.cohortStart, to: SAMPLE.asOf })}
        >
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Input
              aria-label={t("dashboard_range_from")}
              type="date"
              value="2026-10-07"
              readOnly
              className="h-9 w-[150px] rounded-lg border border-[#DDE4E3] bg-white px-2 text-xs text-[#456B68]"
            />
            <span aria-hidden="true" className="text-[#78928F]">
              –
            </span>
            <Input
              aria-label={t("dashboard_range_to")}
              type="date"
              value="2026-11-08"
              readOnly
              className="h-9 w-[150px] rounded-lg border border-[#DDE4E3] bg-white px-2 text-xs text-[#456B68]"
            />
            <Button type="button" variant="outline" size="sm" disabled className="border-[#DDE4E3]">
              {t("dashboard_range_all")}
            </Button>
          </div>
          <ul className="mt-4 grid gap-2">
            {SAMPLE.practices.map((row) => (
              <li
                key={row.key}
                className="grid gap-3 rounded-2xl border border-[#DDE4E3] px-4 py-3 md:grid-cols-[1.6fr_repeat(4,1fr)] md:items-center"
              >
                <div>
                  <p className="font-semibold">{t(row.key)}</p>
                  <p className="mt-0.5 text-xs text-[#78928F]">
                    {row.start} – {row.end}
                  </p>
                </div>
                <Stat label={t("dashboard_started_count")} value={row.started} />
                <Stat label={t("dashboard_checkin_count")} value={row.checkins} />
                <Stat label={t("dashboard_avg_people")} value={row.avgPeople} />
                <Stat label={t("dashboard_avg_length")} value={row.avgLength} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card
          title={t("dashboard_rhythm_heatmap")}
          description={t("dashboard_rhythm_heatmap_desc")}
        >
          <div className="mt-4 grid grid-cols-7 gap-1.5 sm:grid-cols-14">
            {HEAT_COUNTS.map((count, index) => (
              <span
                key={index}
                title={`${count} ${t("dashboard_checkin_count")}`}
                role="img"
                aria-label={`${index + 1}: ${count} ${t("dashboard_checkin_count")}`}
                className="aspect-square rounded-md border border-[#DDE4E3]"
                style={{
                  backgroundColor: `color-mix(in srgb, #16B9B3 ${(count / maxHeat) * 85}%, #EDF8F6)`,
                }}
              />
            ))}
          </div>
        </Card>
        <Card title={t("dashboard_tags")} description={t("dashboard_tags_desc")}>
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              ["demo_tag_listening", 18],
              ["demo_tag_next_step", 14],
              ["demo_tag_follow_up", 11],
              ["demo_tag_confidence", 8],
            ].map(([label, count]) => (
              <span
                key={String(label)}
                className="rounded-full bg-[#E7FAF7] px-3 py-2 text-sm text-[#0D5B59]"
              >
                {t(String(label))} · {count}
              </span>
            ))}
          </div>
        </Card>
        <Card title={t("dashboard_mood")} description={t("dashboard_mood_desc")}>
          <div className="mt-4 space-y-3">
            {MOODS.map((mood) => (
              <div
                key={mood.key}
                className="grid grid-cols-[64px_1fr_28px] items-center gap-3 text-sm"
              >
                <span className="text-[#456B68]">{t(`mood_${mood.key}`)}</span>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#EDF4F3]">
                  <div
                    className="h-full rounded-full bg-[#16B9B3]"
                    style={{ width: `${(mood.count / maxMood) * 100}%` }}
                  />
                </div>
                <span className="text-right text-xs text-[#78928F]">{mood.count}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title={t("dashboard_trend")} description={t("dashboard_trend_desc")}>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-2xl font-semibold text-[#0D7773]">36</p>
              <p className="mt-1 text-xs text-[#78928F]">{t("dashboard_trend_unit")}</p>
            </div>
            <p className="text-xs font-medium text-[#5A7B79]">
              {t("dashboard_trend_delta", { delta: "+8" })}
            </p>
          </div>
          <div
            className="mt-5 flex h-24 items-end gap-2"
            role="img"
            aria-label={t("dashboard_trend_desc")}
          >
            {[30, 44, 36, 54, 43, 63, 49, 58, 45, 70, 63, 78, 61, 88].map((height, index) => (
              <span
                key={index}
                className="flex-1 rounded-t-md bg-[#16B9B3]"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-[#78928F]">
            <span>{t("dashboard_trend_last_week")}</span>
            <span>{t("dashboard_trend_this_week")}</span>
          </div>
        </Card>
        <Card
          title={t("dashboard_time_rhythm")}
          description={t("dashboard_time_rhythm_desc")}
          className="lg:col-span-2"
        >
          <div className="mt-5 flex h-36 items-end gap-2 overflow-hidden sm:gap-3">
            {[1, 0, 0, 0, 0, 1, 2, 3, 2, 4, 8, 12, 6, 3, 4, 8, 13, 10, 6, 3, 1, 0, 0, 0].map(
              (count, hour) => (
                <div key={hour} className="flex min-w-3 flex-1 flex-col items-center gap-1">
                  <span className="text-[10px] text-[#5A7B79]">{count || ""}</span>
                  <div
                    className="w-full rounded-t-md bg-[#16B9B3]"
                    style={{ height: `${Math.max(3, (count / 13) * 96)}px` }}
                  />
                  <span className="text-[9px] text-[#78928F]">
                    {hour % 3 === 0 ? String(hour).padStart(2, "0") : ""}
                  </span>
                </div>
              )
            )}
          </div>
        </Card>
      </div>

      <Card title={t("dashboard_participants")}>
        <ParticipantsTable rows={visiblePeople} />
      </Card>
    </div>
  );
}

function ParticipantsTable({
  rows,
}: {
  rows: typeof participants | readonly (typeof participants)[number][];
}) {
  const t = useTranslations("lighthouse");
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const email = (name: (typeof participants)[number]["name"]) => t(`demo_email_${name.slice(-1)}`);
  const visibleRows = rows.filter(({ name }) =>
    [t(name), email(name)].some((value) => value.toLowerCase().includes(term))
  );
  const columns = [
    ["col_participant", "text-left"],
    ["col_email", "text-left"],
    ["col_practice", "text-left"],
    ["demo_roster_status", "text-left"],
    ["col_start_date", "text-left"],
    ["col_checkins", "text-right"],
    ["col_comments", "text-right"],
    ["col_views", "text-right"],
    ["col_reactions", "text-right"],
  ] as const;
  return (
    <section className="mt-4 space-y-3">
      <DemoSearch label={t("demo_search_people")} value={query} onChange={setQuery} />
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {visibleRows.length
          ? `${visibleRows.length} ${t("demo_roster_records")}`
          : t("demo_no_people")}
      </p>
      {visibleRows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-separate border-spacing-y-2 text-sm">
            <thead>
              <tr className="text-xs text-[#78928F]">
                {columns.map(([key, align]) => (
                  <th key={key} scope="col" className={`px-3 py-2 font-medium ${align}`}>
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((person) => (
                <tr key={person.name} className="bg-white shadow-[0_0_0_1px_#DDE4E3]">
                  <td className="rounded-l-2xl px-3 py-3 font-semibold">{t(person.name)}</td>
                  <td className="px-3 py-3 text-xs text-[#5A7B79]">{email(person.name)}</td>
                  <td className="px-3 py-3 text-[#0D7773]">{t(person.practice)}</td>
                  <td className="px-3 py-3 text-xs text-[#456B68]">{t(person.status)}</td>
                  <td className="px-3 py-3 font-mono text-xs">{person.start}</td>
                  <td className="px-3 py-3 text-right">{person.checkins}</td>
                  <td className="px-3 py-3 text-right">{person.comments}</td>
                  <td className="px-3 py-3 text-right">{person.views}</td>
                  <td className="rounded-r-2xl px-3 py-3 text-right">{person.reactions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Roster() {
  const t = useTranslations("lighthouse");
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card title={t("invite_people")}>
          <label className="mt-4 grid gap-2 text-sm font-medium">
            {t("email_list")}
            <textarea
              readOnly
              value="an.wu@example.com\npo.yu.chen@example.com\nyijun.lin@example.com"
              rows={4}
              className="rounded-xl border border-[#DDE4E3] bg-white p-3 text-sm font-normal"
            />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" disabled className="border-[#DDE4E3]">
              {t("upload_csv")}
            </Button>
            <span className="text-xs text-[#78928F]">{t("demo_invite_csv")}</span>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#78928F]">{t("invite_lawful_use_notice")}</p>
          <Button
            type="button"
            variant="outline"
            disabled
            className="mt-4 rounded-full border-[#DDE4E3]"
          >
            <Users className="mr-2 size-4" aria-hidden="true" />
            {t("preview_list")}
          </Button>
        </Card>
        <Card title={t("invite_link")}>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <div
              className="grid size-24 grid-cols-11 gap-px rounded-xl border border-[#DDE4E3] bg-white p-2"
              role="img"
              aria-label={t("qr_join_cohort")}
            >
              {QR_MATRIX.join("")
                .split("")
                .map((bit, i) => (
                  <span key={i} className={bit === "1" ? "bg-[#173B3D]" : "bg-white"} />
                ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#5A7B79]">{t("invitation_link_label")}</p>
              <p className="mt-1 break-all text-sm text-[#345E5B]">{sampleInviteUrl}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled
                  size="sm"
                  className="rounded-full border-[#DDE4E3]"
                >
                  <Copy className="mr-1.5 size-3.5" aria-hidden="true" />
                  {t("copy_link")}
                </Button>
                <Button type="button" variant="ghost" disabled size="sm" className="rounded-full">
                  {t("reset_invite_link")}
                </Button>
              </div>
            </div>
          </div>
          <div className="mt-4 border-t border-[#EDF4F3] pt-4">
            <Button
              type="button"
              variant="outline"
              disabled
              size="sm"
              className="rounded-full border-[#DDE4E3]"
            >
              <LockKeyhole className="mr-2 size-3.5" aria-hidden="true" />
              {t("pause_joining")}
            </Button>
          </div>
        </Card>
      </div>
      <Card title={t("roster_title")}>
        <ParticipantsTable rows={participants} />
      </Card>
    </div>
  );
}

function Focus() {
  const t = useTranslations("lighthouse");
  const [tab, setTab] = useState<"encourage" | "celebrate">("encourage");
  const currentPeople = focusPeople[tab];
  const feedback = focusPeople.celebrate[0];
  return (
    <div>
      <h2 className="text-xl font-semibold">{t("cohort_nav_focus")}</h2>
      <p className="mt-2 text-sm text-[#5A7B79]">{t("focus_description")}</p>
      <Card className="mt-5" title={t("sample_feedback_requested")}>
        <p className="mt-2 text-sm text-muted-foreground">{t("sample_focus_description")}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold">{t(feedback.name)}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t(feedback.practice)} · {feedback.date}
            </p>
          </div>
          <LighthouseSampleCheckin
            learner={t(feedback.name)}
            practice={t(feedback.practice)}
            date={feedback.date}
          />
        </div>
      </Card>
      <fieldset
        className="mt-6 flex gap-2 rounded-full bg-[#E7FAF7] p-1.5"
        aria-label={t("cohort_nav_focus")}
      >
        {(["encourage", "celebrate"] as const).map((key) => {
          const active = tab === key;
          const count = key === "encourage" ? SAMPLE.peopleToEncourage : SAMPLE.peopleToCelebrate;
          return (
            <Button
              key={key}
              type="button"
              variant={active ? "default" : "ghost"}
              aria-pressed={active}
              onClick={() => setTab(key)}
              className="h-10 flex-1"
            >
              {t(`focus_tab_${key}`)} · {count}
            </Button>
          );
        })}
      </fieldset>
      <Card className="mt-5 p-4 md:p-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] border-separate border-spacing-y-2 text-sm">
            <thead>
              <tr className="text-left text-xs text-[#78928F]">
                {[
                  "col_participant",
                  "col_practice",
                  "col_last_checkin",
                  "col_days_since",
                  "col_messages",
                  tab === "encourage" ? "col_send_encouragement" : "col_send_message",
                ].map((key) => (
                  <th key={key} scope="col" className="px-3 py-1 font-medium">
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {currentPeople.map((person) => (
                <tr key={person.name} className="bg-white shadow-[0_0_0_1px_#DDE4E3]">
                  <td className="rounded-l-2xl px-3 py-3 font-semibold">{t(person.name)}</td>
                  <td className="px-3 py-3 text-[#0D7773]">{t(person.practice)}</td>
                  <td className="px-3 py-3 font-mono text-xs text-[#456B68]">{person.date}</td>
                  <td className="px-3 py-3 font-semibold text-[#A95D00]">
                    {t("days_count", { count: person.daysSince })}
                  </td>
                  <td className="px-3 py-3">
                    <Button
                      type="button"
                      variant="outline"
                      disabled
                      size="sm"
                      className="h-8 rounded-full border-[#DDE4E3]"
                    >
                      <MessageCircle className="mr-1 size-3.5" aria-hidden="true" />
                      {person.messages || t("messages_none")}
                    </Button>
                  </td>
                  <td className="rounded-r-2xl px-3 py-3">
                    <Button
                      type="button"
                      variant="outline"
                      disabled
                      size="icon"
                      className="size-9 rounded-full border-[#DDE4E3] bg-[#F0FBF9] text-[#0D7773]"
                      aria-label={t(
                        tab === "encourage" ? "col_send_encouragement" : "col_send_message"
                      )}
                    >
                      <Send className="size-4" aria-hidden="true" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Activity() {
  const t = useTranslations("lighthouse");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | "checkin" | "comment">("all");
  const entryKinds = { 1: "checkin", 2: "comment", 3: "checkin", 4: "checkin" } as const;
  const feedback = focusPeople.celebrate[0];
  const term = query.trim().toLowerCase();
  const entries = ([1, 2, 3, 4] as const).filter(
    (id) =>
      (kind === "all" || kind === entryKinds[id]) &&
      [t(`demo_feed_person_${id}`), t(`demo_feed_copy_${id}`)].some((value) =>
        value.toLowerCase().includes(term)
      )
  );
  const stats = [
    [SAMPLE.totalCheckins, t("activity_stat_checkin")],
    [SAMPLE.totalComments, t("activity_stat_comment")],
    [7, t("activity_stat_rhythm")],
    [SAMPLE.totalCheckins + SAMPLE.totalComments, t("activity_stat_total")],
  ] as const;

  return (
    <section className="space-y-5" aria-labelledby="demo-activity-heading">
      <h2 id="demo-activity-heading" className="text-xl font-semibold">
        {t("cohort_nav_feed")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("activity_description")}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([value, label]) => (
          <Stat key={label} label={label} value={value} />
        ))}
      </div>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <DemoSearch label={t("activity_search_placeholder")} value={query} onChange={setQuery} />
          <p className="text-sm text-muted-foreground">
            {t("activity_period")} · 2026/11/02 – {SAMPLE.asOf}
          </p>
        </div>
        <fieldset className="mt-3 flex flex-wrap gap-2" aria-label={t("activity_type")}>
          {(
            [
              ["all", "demo_filter_all"],
              ["checkin", "activity_stat_checkin"],
              ["comment", "activity_stat_comment"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={kind === value ? "default" : "outline"}
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
            >
              {t(label)}
            </Button>
          ))}
        </fieldset>
      </Card>
      <Card title={t("activity_all_learning")}>
        {entries.length ? (
          <ol className="mt-4 space-y-4">
            {entries.map((id) => (
              <li
                key={id}
                className="border-b border-primary-lightest pb-4 last:border-0 last:pb-0"
              >
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
                  {t(`demo_feed_person_${id}`)}
                  <small className="text-xs font-normal text-muted-foreground">
                    {t(`demo_feed_time_${id}`)}
                  </small>
                </p>
                <p className="mt-1 text-sm leading-6">{t(`demo_feed_copy_${id}`)}</p>
                {id === 1 && (
                  <div className="mt-3">
                    <LighthouseSampleCheckin
                      learner={t(feedback.name)}
                      practice={t(feedback.practice)}
                      date={feedback.date}
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">{t("demo_no_activity")}</p>
        )}
      </Card>
    </section>
  );
}

function Outcomes() {
  const t = useTranslations("lighthouse");
  const outcomes = [
    [SAMPLE.joined, t("outcome_stat_participants")],
    [SAMPLE.started, t("outcome_stat_activated")],
    [SAMPLE.totalCheckins, t("outcome_stat_checkins")],
    [SAMPLE.totalComments, t("outcome_stat_comments")],
  ] as const;
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">{t("cohort_nav_outcome")}</h2>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-[#5A7B79]">{t("outcome_description")}</p>
        <span className="w-fit rounded-full bg-[#FFF4D6] px-3 py-1 text-xs font-semibold text-[#7A6120]">
          {t("outcome_phase_in_progress")}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {outcomes.map(([value, label], index) => (
          <div
            key={label}
            className={`rounded-[18px] border p-4 ${index === 3 ? "border-[#F0D9B7] bg-[#FFFCF7]" : "border-[#DDE4E3] bg-white"}`}
          >
            <p
              className={`text-[22px] font-bold ${index === 3 ? "text-[#A95D00]" : "text-[#0D7773]"}`}
            >
              {value}
            </p>
            <p className="mt-1 text-xs text-[#78928F]">{label}</p>
          </div>
        ))}
      </div>
      <Card title={t("demo_outcome_summary")}>
        <p className="mt-3 text-sm leading-6 text-[#456B68]">{t("demo_outcome_ai_copy")}</p>
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#78928F]">
          <Sparkles className="size-3.5" aria-hidden="true" />
          {t("demo_outcome_phase")}
        </p>
      </Card>
      <div className="grid gap-5 md:grid-cols-2">
        <Card title={t("demo_outcome_practice")}>
          <div className="mt-4 space-y-3">
            {SAMPLE.practices.map((practice) => (
              <div
                key={practice.key}
                className="flex items-center justify-between rounded-2xl bg-[#F4F8F7] p-3 text-sm"
              >
                <span>{t(practice.key)}</span>
                <strong className="text-[#0D7773]">
                  {practice.checkins} {t("dashboard_checkin_count")}
                </strong>
              </div>
            ))}
          </div>
        </Card>
        <Card title={t("demo_outcome_progress")}>
          <div className="mt-4 space-y-3">
            {participants.map((person) => (
              <div key={person.name} className="flex items-center justify-between text-sm">
                <span>{t(person.name)}</span>
                <span className="text-[#0D7773]">
                  {person.checkins} {t("dashboard_checkin_count")}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card title={t("demo_outcome_feedback")} description={t("demo_outcome_feedback_note")}>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {[1, 2].map((n) => (
            <blockquote
              key={n}
              className="rounded-2xl bg-[#F4F8F7] p-4 text-sm leading-6 text-[#456B68]"
            >
              “{t(`demo_outcome_reflection_${n}`)}”
            </blockquote>
          ))}
        </div>
      </Card>
      <Card title={t("outcome_export_title")} description={t("outcome_export_description")}>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            type="button"
            disabled
            className="h-auto min-w-[220px] flex-col items-start gap-0.5 rounded-2xl bg-[#F0FBF9] px-5 py-3 text-left text-[#0D5B59]"
          >
            <span className="flex items-center gap-2 font-semibold">
              <BookOpenText className="size-4" aria-hidden="true" />
              {t("outcome_export_report")}
            </span>
            <span className="text-xs font-normal text-[#5A7B79]">
              {t("outcome_export_report_hint")}
            </span>
          </Button>
          <Button
            type="button"
            disabled
            variant="outline"
            className="min-w-[220px] rounded-2xl border-[#DDE4E3]"
          >
            {t("outcome_export_learners")}
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function LighthouseSampleProgram() {
  const t = useTranslations("lighthouse");
  const { href } = useLighthouseOrganization();
  return (
    <section className="mt-7 rounded-3xl border border-[#DDE4E3] bg-white p-5 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#78928F]">{t("workspace_sample_series")}</p>
        <LighthouseDemoVisibilityControl contextual />
      </header>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t("demo_program_name")}</h2>
          <p className="mt-1 max-w-3xl text-sm text-[#78928F]">{t("demo_program_copy")}</p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled
            size="icon"
            aria-label={t("edit")}
            className="rounded-full border-[#DDE4E3]"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled
            size="icon"
            aria-label={t("more_actions")}
            className="rounded-full border-[#DDE4E3]"
          >
            <MoreVertical className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF4F3] pt-5">
        <h3 className="font-semibold">{t("cohorts_title")}</h3>
      </div>
      <article className="mt-4 rounded-2xl border border-[#DDE4E3] p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-semibold">{t("demo_sample_name")}</h4>
            <span className="rounded-full bg-[#EDF8F6] px-2.5 py-1 text-xs font-medium text-[#0D7773]">
              {t("cohort_status_published")}
            </span>
            <span className="rounded-full bg-[#FFF4D6] px-2.5 py-1 text-[10px] font-semibold text-[#7A6120]">
              {t("demo_badge")}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled
            size="icon"
            aria-label={t("more_actions")}
            className="rounded-full border-[#DDE4E3]"
          >
            <MoreVertical className="size-4" aria-hidden="true" />
          </Button>
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#78928F]">
          <span>
            {SAMPLE.cohortStart} — {SAMPLE.cohortEnd}
          </span>
          <span>· / {t("demo_cohort_slug")}</span>
          <span>· {t("cohort_info_private")}</span>
          <span>· {t("cohort_info_fee_free")}</span>
        </p>
        <div className="mt-5 grid gap-4 border-t border-[#EDF4F3] pt-4 md:grid-cols-[150px_1fr] md:items-center">
          <div
            className="mx-auto grid size-28 grid-cols-11 gap-px rounded-lg border border-[#DDE4E3] bg-white p-2 md:mx-0"
            role="img"
            aria-label={t("qr_join_cohort")}
          >
            {QR_MATRIX.join("")
              .split("")
              .map((bit, i) => (
                <span key={i} className={bit === "1" ? "bg-[#173B3D]" : "bg-white"} />
              ))}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold tracking-[0.12em] text-[#78928F]">
              {t("demo_invite_link")}
            </p>
            <p className="mt-1 break-all text-sm">{sampleInviteUrl}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled
                size="sm"
                className="rounded-full border-[#DDE4E3]"
              >
                <Copy className="mr-1.5 size-3.5" aria-hidden="true" />
                {t("demo_copy_link")}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled
                size="sm"
                className="rounded-full border-[#DDE4E3]"
              >
                <Pencil className="mr-1.5 size-3.5" aria-hidden="true" />
                {t("edit")}
              </Button>
              <CustomLink
                href={href(lighthouseSampleHref())}
                className="inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium text-[#0D7773] hover:bg-[#EDF8F6]"
              >
                {t("manage_cohort")}
                <ArrowUpRight className="ml-1 size-3.5" aria-hidden="true" />
              </CustomLink>
            </div>
          </div>
        </div>
        <p className="mt-4 flex items-center gap-2 border-t border-[#EDF4F3] pt-3 text-xs text-[#78928F]">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          {t("demo_cohort_sessions")}
        </p>
      </article>
    </section>
  );
}

export function LighthouseSampleTemplates() {
  const { user } = useAuth();
  return user ? <SampleTemplateLibrary key={user.id} viewerId={String(user.id)} /> : null;
}

function SampleTemplateLibrary({ viewerId }: { viewerId: string }) {
  const t = useTranslations("lighthouse");
  const { href } = useLighthouseOrganization();
  const [query, setQuery] = useState("");
  const contentId = useId();
  const preference = getStorage<Record<string, boolean>>(
    StorageEnum.LighthouseSampleTemplatesCollapsed
  );
  const [collapsed, setCollapsed] = useState(() => preference.get()?.[viewerId] === true);
  const templateItems = [
    { id: 1, days: 21, frequency: "3–5", minutes: 10, assigned: true },
    { id: 2, days: 14, frequency: "2–3", minutes: 1, assigned: true },
    { id: 3, days: 7, frequency: "3–5", minutes: 5, assigned: false },
  ] as const;
  const term = query.trim().toLowerCase();
  const visibleTemplates = templateItems.filter(({ id }) =>
    t(`demo_template_${id}`).toLowerCase().includes(term)
  );

  function toggleTemplates() {
    const next = !collapsed;
    setCollapsed(next);
    preference.set({ ...preference.get(), [viewerId]: next });
  }

  return (
    <section className="mt-8 border-t border-primary-lighter pt-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t("workspace_sample_templates")}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            aria-controls={contentId}
            aria-expanded={!collapsed}
            onClick={toggleTemplates}
          >
            {t(
              collapsed ? "workspace_sample_templates_show" : "workspace_sample_templates_collapse"
            )}
            <ChevronDown
              className={collapsed ? "size-4" : "size-4 rotate-180"}
              aria-hidden="true"
            />
          </Button>
          <LighthouseDemoVisibilityControl contextual />
        </div>
      </header>
      <div id={contentId} hidden={collapsed}>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <DemoSearch label={t("demo_template_search")} value={query} onChange={setQuery} />
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {visibleTemplates.length
              ? `${visibleTemplates.length} ${t("demo_template_count")}`
              : t("demo_no_templates")}
          </p>
        </div>
        <div className="mt-4 space-y-4">
          {visibleTemplates.map(({ id, days, frequency, minutes, assigned }) => (
            <Card key={id} title={t(`demo_template_${id}`)}>
              <p className="mt-2 text-sm text-muted-foreground">{t(`demo_template_desc_${id}`)}</p>
              <p className="mt-2 text-sm">
                {days} {t("demo_template_days")} · {frequency} {t("demo_template_days_per_week")} ·{" "}
                {minutes} {t("demo_template_minutes")}
              </p>
              <details className="mt-4 rounded-xl bg-primary-palest p-3">
                <summary className="cursor-pointer rounded text-sm font-semibold text-primary-darker focus-visible:outline-2 focus-visible:outline-offset-2">
                  {t("demo_template_preview")}
                </summary>
                <p className="mt-2 text-sm leading-6">{t(`demo_template_prompt_${id}`)}</p>
              </details>
              <footer className="mt-4 flex flex-wrap items-center gap-3 border-t border-primary-lightest pt-3 text-sm">
                <p className="font-medium">{t("demo_template_bind_cohort")}</p>
                {assigned ? (
                  <CustomLink
                    className="rounded-full bg-primary-lightest px-3 py-1.5 text-primary-darker hover:underline"
                    href={href(lighthouseSampleHref())}
                  >
                    {t("demo_sample_name")}
                  </CustomLink>
                ) : (
                  <p className="text-muted-foreground">{t("demo_template_unbound")}</p>
                )}
              </footer>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
