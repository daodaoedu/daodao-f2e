import { afterEach, assert, describe, expect, it, vi } from "vitest";
import {
  authorizeGoogleCalendar,
  changeGoogleCalendar,
  getGoogleCalendar,
} from "../google-calendar";

const route = "/api/v1/me/google-calendar";

function intercept(data: unknown, status = 200) {
  const requests: Request[] = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(new Request(input, init));
    return Response.json({ data }, { status });
  });
  return requests;
}
afterEach(() => vi.unstubAllGlobals());

describe("Google Calendar integration", () => {
  it("only sends consent to the authenticated API and returns the Google redirect", async () => {
    const url = "https://accounts.google.com/o/oauth2/v2/auth?state=abc";
    const requests = intercept({ url });
    await expect(authorizeGoogleCalendar()).resolves.toBe(url);
    const [request] = requests;
    assert(request);
    expect(request.credentials).toBe("include");
    expect(new URL(request.url).pathname).toBe(`${route}/connect`);
    expect(request.method).toBe("POST");
    expect(await request.json()).toEqual({ consent: true });
  });
  it.each([
    "https://accounts.google.com.example.org/",
    "http://accounts.google.com/",
    "javascript:alert(1)",
    "https://accounts.google.com@attacker.example/",
  ])("refuses unsafe redirect %s", async (url) => {
    intercept({ url });
    await expect(authorizeGoogleCalendar()).rejects.toThrow();
  });
  it("reads the authenticated integration without HTTP cache", async () => {
    const data = {
      linked: false,
      enabled: false,
      email: null,
      calendarId: null,
      status: "idle",
      calendars: [],
    };
    const requests = intercept(data);
    await expect(getGoogleCalendar()).resolves.toEqual(data);
    assert(requests[0]);
    expect(requests[0].cache).toBe("no-store");
    expect(new URL(requests[0].url).pathname).toBe(route);
  });
  it("sends a single preference at a time and keeps retry distinct from unlink", async () => {
    const requests = intercept({ ok: true });
    await changeGoogleCalendar({ enabled: false });
    await changeGoogleCalendar({ calendarId: "私人課程 A" });
    await changeGoogleCalendar("retry");
    await changeGoogleCalendar("disconnect");
    expect(requests.map((r) => [r.method, new URL(r.url).pathname])).toEqual([
      ["PATCH", route],
      ["PATCH", route],
      ["POST", `${route}/retry`],
      ["DELETE", route],
    ]);
    assert(requests[0] && requests[1] && requests[2]);
    expect(await requests[0].json()).toEqual({ enabled: false });
    expect(await requests[1].json()).toEqual({ calendarId: "私人課程 A" });
    expect(requests[2].headers.get("content-type")).toContain("application/json");
  });
  it("surfaces rejected updates without reporting success", async () => {
    intercept(null, 403);
    await expect(changeGoogleCalendar({ calendarId: "not-owned" })).rejects.toMatchObject({
      status: 403,
    });
  });
});
