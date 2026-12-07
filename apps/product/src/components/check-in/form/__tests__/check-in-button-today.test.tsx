import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CheckInButton } from "../check-in-sheet";

vi.mock("@daodao/i18n", () => ({
  useLocale: () => "zh-TW",
  useTranslations: () => (key: string) => key,
}));
vi.mock("@daodao/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/use-check-in-sheet", () => ({
  useCheckInSheet: () => ({ openCheckInSheet: vi.fn() }),
}));
vi.mock("@/hooks/use-early-start-dialog", () => ({
  EarlyStartResult: { Confirmed: "confirmed" },
  useEarlyStartDialog: () => ({ openEarlyStartDialog: vi.fn() }),
}));
vi.mock("../hooks/use-check-in-submit", () => ({
  useCheckInSubmit: () => ({ submitCheckIn: vi.fn() }),
}));

/** 東京瀏覽器 12/8 00:30＝台北 12/7 23:30（daodao#613 AC-02） */
const TOKYO_AFTER_MIDNIGHT = new Date("2026-12-07T15:30:00Z");
/** 台北 12/8 00:00 */
const TAIPEI_NEXT_DAY = new Date("2026-12-07T16:00:00Z");

const render = (props: { today?: Date; startDate?: string }) =>
  renderToStaticMarkup(
    <CheckInButton
      practiceId="cohort-practice"
      practiceStatus="in_progress"
      taskTitle="cohort practice"
      startDate={props.startDate ?? "2026-12-01"}
      endDate="2026-12-07"
      disableBeforeStartDate
      today={props.today}
    />
  );

describe("CheckInButton reference day (daodao#613)", () => {
  beforeAll(() => vi.stubEnv("TZ", "Asia/Tokyo"));
  afterAll(() => vi.unstubAllEnvs());
  afterEach(() => vi.useRealTimers());

  it("keeps check-in open on the cohort's last local day even after the browser crossed midnight", () => {
    vi.useFakeTimers();
    vi.setSystemTime(TOKYO_AFTER_MIDNIGHT);

    const html = render({ today: new Date(2026, 11, 7) });

    expect(html).toContain("button_check_in");
    expect(html).not.toContain("button_view_summary");
    expect(html).not.toContain('disabled=""');
  });

  it("falls back to the browser day when no reference day is given", () => {
    vi.useFakeTimers();
    vi.setSystemTime(TOKYO_AFTER_MIDNIGHT);

    expect(render({})).toContain("button_view_summary");
  });

  it("switches to the summary once the cohort's local day passes the end date", () => {
    vi.useFakeTimers();
    vi.setSystemTime(TAIPEI_NEXT_DAY);

    expect(render({ today: new Date(2026, 11, 8) })).toContain("button_view_summary");
  });

  it("judges the start date with the same reference day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(TOKYO_AFTER_MIDNIGHT);

    // 瀏覽器已是 12/8，但場次當地仍是 12/7：12/8 開始的實踐尚不可打卡
    expect(render({ today: new Date(2026, 11, 7), startDate: "2026-12-08" })).toContain(
      'disabled=""'
    );
  });
});
