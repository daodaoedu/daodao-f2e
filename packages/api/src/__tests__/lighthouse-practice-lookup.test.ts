import { describe, expect, it, vi } from "vitest";
import { getLighthouseParticipantPracticeId } from "../services/cohort";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../client", () => ({ client: { GET: get } }));
const externalId = "19e10fbd-9b62-44de-97cc-115ef462ad12";
function response(userId = 3, id = 4, uuid: string | null = externalId) {
  return {
    data: {
      success: true,
      timestamp: "2026-12-14T00:00:00.000Z",
      data: {
        participant: { userId, nickname: "Reader", avatar: null },
        practice: { id, externalId: uuid, title: "Reading", startDate: null, endDate: null },
        items: [],
        total: 0,
        nextCursor: null,
      },
    },
  };
}
describe("dashboard practice lookup", () => {
  it("checks the selected row again after an error", async () => {
    get
      .mockResolvedValueOnce({ error: { message: "unavailable" } })
      .mockResolvedValueOnce(response());
    expect(await getLighthouseParticipantPracticeId(1, 2, 3, 4)).toBeNull();
    expect(await getLighthouseParticipantPracticeId(1, 2, 3, 4)).toBe(externalId);
    expect(get).toHaveBeenLastCalledWith(
      "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/participants/{userId}/practices/{practiceId}/checkins",
      expect.objectContaining({
        params: { path: { programId: 1, cohortId: 2, userId: 3, practiceId: 4 } },
      })
    );
  });
  it.each([
    response(5),
    response(3, 6),
    response(3, 4, null),
    response(3, 4, "bad"),
  ])("rejects another row or an invalid identifier", async (result) => {
    get.mockResolvedValueOnce(result);
    expect(await getLighthouseParticipantPracticeId(1, 2, 3, 4)).toBeNull();
  });
});
