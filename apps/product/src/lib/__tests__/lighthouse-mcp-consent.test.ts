import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getLighthouseMcpCallback,
  isLighthouseMcpTransaction,
  parseLighthouseMcpAccess,
  requestLighthouseMcpCode,
  revokeLighthouseMcpAccess,
} from "../lighthouse-mcp-consent";

const transactionId = "A".repeat(43);
const code = "C".repeat(43);

afterEach(() => vi.unstubAllGlobals());

describe("Lighthouse MCP consent", () => {
  it.each([
    undefined,
    "http://worker.example",
    "https://worker.example/path",
    "https://worker.example/path/..",
    "https://worker.example?callback=elsewhere",
    "https://worker.example#",
    "https://user:pass@worker.example",
  ])("disables consent with unsafe origin config %j", (origin) => {
    expect(getLighthouseMcpCallback(origin)).toBeNull();
  });

  it("pins callback to the configured HTTPS origin and fixed path", () => {
    expect(getLighthouseMcpCallback("https://worker.example/")).toBe(
      "https://worker.example/oauth/complete"
    );
  });

  it("validates the Worker transaction ID before showing approval", () => {
    expect(isLighthouseMcpTransaction(transactionId)).toBe(true);
    expect(isLighthouseMcpTransaction([transactionId, transactionId])).toBe(false);
    expect(isLighthouseMcpTransaction(`${transactionId}\n`)).toBe(false);
    expect(isLighthouseMcpTransaction("https://elsewhere.test")).toBe(false);
  });

  it("obtains the one-time code with the current session and a JSON POST", async () => {
    const request = vi.fn().mockResolvedValue(Response.json({ success: true, data: { code } }));
    vi.stubGlobal("fetch", request);

    expect(await requestLighthouseMcpCode("https://api.example", transactionId)).toBe(code);
    expect(request).toHaveBeenCalledTimes(1);
    const [url, init] = request.mock.calls[0] ?? [];
    expect(String(url)).toBe("https://api.example/api/v1/lighthouse-mcp/consent");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "include",
      redirect: "error",
      cache: "no-store",
      body: JSON.stringify({ transactionId }),
    });
  });

  it("treats only an explicit manage request as management access", () => {
    expect(parseLighthouseMcpAccess("manage")).toBe("manage");
    for (const value of [undefined, "read", "MANAGE", ["manage"], "manage "]) {
      expect(parseLighthouseMcpAccess(value)).toBe("read");
    }
  });

  it("asks the server for management scope only when management was requested", async () => {
    const request = vi
      .fn()
      .mockImplementation(async () => Response.json({ success: true, data: { code } }));
    vi.stubGlobal("fetch", request);

    expect(await requestLighthouseMcpCode("https://api.example", transactionId, "manage")).toBe(
      code
    );
    expect(await requestLighthouseMcpCode("https://api.example", transactionId, "read")).toBe(code);
    expect(request.mock.calls.map(([, init]) => JSON.parse(init.body))).toEqual([
      { transactionId, scopes: ["checkins:read", "lighthouse:manage"] },
      { transactionId },
    ]);
  });

  it.each([
    { status: 403, code },
    { status: 200, code: "not-a-code" },
  ])("rejects invalid consent data or HTTP denial (%j)", async ({ status, code }) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ success: true, data: { code } }, { status }))
    );
    expect(await requestLighthouseMcpCode("https://api.example", transactionId)).toBeNull();
  });
  it("revokes the current session's grants without sending an account identifier", async () => {
    const request = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", request);
    expect(await revokeLighthouseMcpAccess("https://api.example")).toBe(true);
    expect(request).toHaveBeenCalledWith(
      new URL("https://api.example/api/v1/lighthouse-mcp/revoke-all"),
      expect.objectContaining({ method: "POST", credentials: "include", body: "{}" })
    );
  });
  it("does not report a denied revocation as successful", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
    expect(await revokeLighthouseMcpAccess("https://api.example")).toBe(false);
  });
});
