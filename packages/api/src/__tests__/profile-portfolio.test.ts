import { describe, expect, it, vi } from "vitest";
import { readProfilePortfolio, saveProfileServices } from "../services/profile-portfolio";
import { getUserProfileByIdentifier } from "../services/user";

const { wrapFetch } = vi.hoisted(() => ({ wrapFetch: vi.fn() }));
vi.mock("../client", () => ({
  getApiBaseUrl: () => "https://api.example.test",
  unauthorizedHandler: { wrapFetch },
}));

const service = { name: "Mentoring", description: "Weekly" };
const event = {
  id: 42,
  title: "Workshop",
  start: "2026-01-01",
  end: "2026-01-03",
  format: "sync,physical",
};
const portfolio = { partner: true, services: [service], recent: [], past: [event], joined: 0 };
describe("public portfolio boundary", () => {
  it("keeps zero and only returns public nested fields", async () => {
    wrapFetch.mockResolvedValueOnce(
      Response.json({
        success: true,
        data: {
          id: "id",
          portfolio: {
            ...portfolio,
            drafts: ["hidden"],
            services: [{ ...service, creator: "private" }],
            past: [{ ...event, participants: ["private"] }],
          },
        },
      })
    );
    expect((await getUserProfileByIdentifier("id")).data.portfolio).toEqual(portfolio);
  });
  it("omits unavailable, malformed and revoked collections", () => {
    for (const value of [
      null,
      undefined,
      { ...portfolio, partner: false },
      { ...portfolio, past: [{ ...event, id: 0 }] },
    ])
      expect(readProfilePortfolio(value)).toBeUndefined();
  });
  it("keeps an empty partner badge without inventing participation", () => {
    expect(readProfilePortfolio({ partner: true, services: [], recent: [], past: [] })).toEqual({
      partner: true,
      services: [],
      recent: [],
      past: [],
    });
  });
  it("sends the displayed identity and returns the saved version, including removal", async () => {
    for (const services of [[service], []]) {
      wrapFetch.mockResolvedValueOnce(Response.json({ success: true, data: { services } }));
      const input = services.map((row) => ({ ...row, name: " Mentoring " }));
      expect(await saveProfileServices("owner", input)).toEqual(services);
      expect(wrapFetch).toHaveBeenLastCalledWith(
        "https://api.example.test/api/v1/users/me/portfolio/services",
        expect.objectContaining({
          method: "PUT",
          credentials: "include",
          body: JSON.stringify({ profileId: "owner", services }),
        })
      );
    }
  });
  it("rejects failed or partial saves and leaves the original draft available", async () => {
    const draft = Object.freeze({ ...service });
    for (const response of [
      Response.json({ error: { message: "unauthorized" } }, { status: 403 }),
      Response.json({ success: false, data: { services: [] } }),
      Response.json({ success: true, data: {} }),
    ]) {
      wrapFetch.mockResolvedValueOnce(response);
      await expect(saveProfileServices("owner", [draft])).rejects.toThrow();
      expect(draft).toEqual(service);
    }
  });
});
