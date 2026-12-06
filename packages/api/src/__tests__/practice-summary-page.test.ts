import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGet = vi.fn();
const mockPatch = vi.fn();
vi.mock("../client", () => ({
  client: {
    GET: (...args: unknown[]) => mockGet(...args),
    PATCH: (...args: unknown[]) => mockPatch(...args),
  },
}));

import {
  classifyPracticeSummaryError,
  getPracticeSummaryPage,
  updatePracticeNextIntent,
} from "../services/practice-summary-page";

const errorResponse = (status: number, error: unknown) => ({
  data: undefined,
  error,
  response: new Response(null, { status }),
});

const loadError = async () => {
  try {
    await getPracticeSummaryPage("practice-1");
  } catch (error) {
    return error;
  }
  throw new Error("expected getPracticeSummaryPage to throw");
};

describe("practice summary page load errors", () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  it("treats 404 (missing, private or not ended for visitors) as notFound", async () => {
    mockGet.mockResolvedValue(
      errorResponse(404, { success: false, error: { code: "NOT_FOUND", message: "找不到" } })
    );
    expect(classifyPracticeSummaryError(await loadError())).toBe("notFound");
  });

  it("treats owner 409 PRACTICE_NOT_ENDED as notEnded", async () => {
    mockGet.mockResolvedValue(
      errorResponse(409, {
        success: false,
        error: { code: "CONFLICT", message: "尚未結束", details: { reason: "PRACTICE_NOT_ENDED" } },
      })
    );
    expect(classifyPracticeSummaryError(await loadError())).toBe("notEnded");
  });

  it("does not treat other conflicts or server errors as redirects", async () => {
    mockGet.mockResolvedValue(
      errorResponse(409, { success: false, error: { code: "CONFLICT", message: "x" } })
    );
    expect(classifyPracticeSummaryError(await loadError())).toBe("other");

    mockGet.mockResolvedValue(
      errorResponse(500, { success: false, error: { code: "INTERNAL", message: "x" } })
    );
    expect(classifyPracticeSummaryError(await loadError())).toBe("other");
    expect(classifyPracticeSummaryError(new TypeError("Failed to fetch"))).toBe("other");
  });
});

describe("updatePracticeNextIntent", () => {
  beforeEach(() => {
    mockPatch.mockReset();
  });

  it("saves only the answer without asking the server to copy the practice as a draft", async () => {
    mockPatch.mockResolvedValue({
      data: { success: true, data: { nextIntent: "先每天寫一行" } },
      response: new Response(null, { status: 200 }),
    });

    await expect(updatePracticeNextIntent("practice-1", "先每天寫一行")).resolves.toBe(
      "先每天寫一行"
    );
    const [, options] = mockPatch.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(options.body).toEqual({ nextIntent: "先每天寫一行" });
  });

  it("throws with the HTTP status so the form keeps the input for retry", async () => {
    mockPatch.mockResolvedValue(
      errorResponse(403, { success: false, error: { code: "FORBIDDEN", message: "只有本人" } })
    );
    await expect(updatePracticeNextIntent("practice-1", "x")).rejects.toMatchObject({
      status: 403,
    });
  });
});
