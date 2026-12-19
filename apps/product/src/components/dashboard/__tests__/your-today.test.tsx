import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { YourToday } from "../your-today";

const { useMyCohorts, useMyPractices } = vi.hoisted(() => ({
  useMyCohorts: vi.fn(),
  useMyPractices: vi.fn(),
}));

vi.mock("@daodao/api", () => ({ useMyCohorts, useMyPractices }));
vi.mock("@daodao/auth", () => ({ useAuth: () => ({ user: { name: "Test Learner" } }) }));
vi.mock("@daodao/i18n", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@daodao/ui/components/custom-link", () => ({
  CustomLink: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@/components/check-in", () => ({
  CheckInButton: ({
    practiceId,
    endDate,
    today,
  }: {
    practiceId: string;
    endDate: string;
    today?: Date;
  }) => (
    <button
      data-practice={practiceId}
      data-end={endDate}
      data-today={today ? today.toDateString() : undefined}
      type="button"
    >
      Check in
    </button>
  ),
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const practice = (id: string, endDate?: string) => ({
  id,
  title: id,
  startDate: "2026-12-01",
  endDate,
  status: "active",
});

const cohort = (cohortId: number, endDate: string) => ({
  cohortId,
  displayName: `Cohort ${cohortId}`,
  startDate: "2026-12-01T00:00:00.000Z",
  endDate,
  timezone: "Asia/Taipei",
});

describe("My Day expiry", () => {
  it("hides expired personal, challenge, and legacy cohort practices and their check-in buttons", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 7, 12));
    useMyCohorts.mockReturnValue({ data: { data: [] } });
    useMyPractices.mockReturnValue({
      data: {
        data: [
          { ...practice("expired-personal"), durationDays: 6 },
          { ...practice("ending-today", "2026-12-07"), cohortId: null },
          { ...practice("another-personal", "2026-12-08"), cohortId: null },
          { ...practice("expired-legacy", "2026-12-05"), cohortId: 10 },
          {
            ...practice("expired-challenge", "2026-12-06"),
            cohortId: 20,
            cohortEndDate: "2026-12-31",
            isChallenge: true,
          },
        ],
      },
    });

    const html = renderToStaticMarkup(<YourToday />);

    expect(html).not.toContain("expired-");
    expect(html).toContain('data-practice="ending-today"');
    expect(html).toContain('data-practice="another-personal"');
  });

  it("uses membership dates for both the shortcut and the associated practice", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-06T16:00:00Z"));
    useMyCohorts.mockReturnValue({
      data: {
        data: [cohort(1, "2026-12-06T00:00:00.000Z"), cohort(2, "2026-12-07T00:00:00.000Z")],
      },
    });
    useMyPractices.mockReturnValue({
      data: {
        data: [
          { ...practice("expired-with-cohort", "2026-12-31"), cohortId: 1 },
          { ...practice("active-with-cohort", "2026-12-05"), cohortId: 2 },
          {
            ...practice("expired-with-partial-dates", "2026-12-31"),
            cohortId: 3,
            cohortEndDate: "2026-12-05",
          },
        ],
      },
    });

    const html = renderToStaticMarkup(<YourToday />);

    expect(html).not.toContain('href="/cohorts/1"');
    expect(html).not.toContain("expired-with-cohort");
    expect(html).not.toContain("expired-with-partial-dates");
    expect(html).toContain('href="/cohorts/2"');
    expect(html).toContain('data-practice="active-with-cohort" data-end="2026-12-07"');
  });
});

describe("My Day across time zones (daodao#613 AC-02)", () => {
  beforeAll(() => vi.stubEnv("TZ", "Asia/Tokyo"));
  afterAll(() => vi.unstubAllEnvs());

  const render = (at: string) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(at));
    useMyCohorts.mockReturnValue({ data: { data: [cohort(7, "2026-12-07T00:00:00.000Z")] } });
    useMyPractices.mockReturnValue({
      data: { data: [{ ...practice("taipei-practice", "2026-12-31"), cohortId: 7 }] },
    });
    return renderToStaticMarkup(<YourToday />);
  };

  it("keeps the Taipei cohort row and gives its check-in the Taipei day while Tokyo is past midnight", () => {
    // 東京 12/8 00:30＝台北 12/7 23:30
    const html = render("2026-12-07T15:30:00Z");

    expect(html).toContain('href="/cohorts/7"');
    expect(html).toContain(
      `data-practice="taipei-practice" data-end="2026-12-07" data-today="${new Date(2026, 11, 7).toDateString()}"`
    );
  });

  it("removes the shortcut and the row once Taipei reaches the next day", () => {
    const html = render("2026-12-07T16:00:00Z");

    expect(html).not.toContain('href="/cohorts/7"');
    expect(html).not.toContain("taipei-practice");
  });
});
