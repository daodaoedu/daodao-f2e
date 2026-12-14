import { expect, it } from "vitest";
import { getCheckInCommentsHref } from "../check-in-comment-link";

it("shares only the thread when the source URL already points at a reply", () => {
  expect(getCheckInCommentsHref("/practices/p/check-ins/7?commentId=4#old")).toBe(
    "/practices/p/check-ins/7?comments=1"
  );
});

it("keeps the reply ID as a single query value", () => {
  expect(getCheckInCommentsHref("/practices/p/check-ins/7", "a&b")).toBe(
    "/practices/p/check-ins/7?comments=1&commentId=a%26b"
  );
});
