import { describe, expect, it } from "vitest";
import { type IPortfolio, portfolioView } from "../model";

const empty: IPortfolio = {
  name: "Ada",
  identifier: "ada",
  partner: true,
  services: [],
  past: [],
  recent: [],
};
const first = { title: "One", start: "2026-01-01", end: "2026-01-20", id: 1 } as const;
const profile: IPortfolio = {
  ...empty,
  services: [{ name: "Design", description: "Lab" }],
  recent: [first],
  past: [first, { ...first, title: "Two", id: 2, end: "2026-02-01" }],
  joined: 0,
  connectionsCount: 0,
  hideConnectionsCount: true,
};
describe("portfolio visibility", () => {
  it.each([true, false])("drops stale partner data on revocation (owner %s)", (owner) => {
    expect(portfolioView({ ...profile, partner: false }, owner)).toMatchObject({
      recent: [],
      past: [],
      services: [],
      joined: null,
      showServices: false,
    });
  });
  it("lets only the owner create a first service", () => {
    expect(portfolioView(empty, true).showServices).toBe(true);
    expect(portfolioView(empty, false).showServices).toBe(false);
    expect(portfolioView(profile, false).showServices).toBe(true);
  });
  it("orders past events by end date and preserves a real zero", () => {
    const view = portfolioView(profile, false);
    expect(view.past.map((p) => p.title)).toEqual(["Two", "One"]);
    expect(view.joined).toBe(0);
    expect(portfolioView({ ...profile, joined: null }, false).joined).toBeNull();
    expect(portfolioView({ ...profile, past: [] }, false).joined).toBeNull();
  });
  it("distinguishes hidden, missing and zero connections", () => {
    expect(portfolioView(profile, true).connections).toBe(0);
    expect(portfolioView(profile, false).connections).toBeNull();
    expect(portfolioView({ ...profile, hideConnectionsCount: false }, false).connections).toBe(0);
    expect(portfolioView(empty, true).connections).toBeNull();
  });
  it("omits blank titles", () => {
    expect(portfolioView({ ...empty, professionalTitle: "  " }, true).title).toBeNull();
    expect(portfolioView({ ...empty, professionalTitle: " Coach " }, false).title).toBe("Coach");
  });
});
