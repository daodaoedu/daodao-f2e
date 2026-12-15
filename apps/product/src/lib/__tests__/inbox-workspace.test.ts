import { describe, expect, it } from "vitest";
import { InboxScope, inboxHref, roomListHref } from "../inbox-workspace";

describe("room list navigation", () => {
  it.each([
    InboxScope.personal,
    InboxScope.lighthouse,
  ])("restores %s and the second organization", (scope) => {
    const url = new URL(inboxHref("/messages/42", scope, 22, true), "https://example.org");
    expect(roomListHref(url.searchParams)).toBe(
      `/messages?workspace=${scope}&organizationId=22&inboxFrom=lighthouse`
    );
  });
  it("keeps direct links free of unrecognized workspace parameters", () => {
    expect(roomListHref(new URLSearchParams("workspace=bad&organizationId=22"))).toBe("/messages");
  });
});
