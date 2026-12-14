import type { ChatRoomType } from "@daodao/api";

export const InboxScope = { personal: "personal", lighthouse: "lighthouse", all: "all" } as const;
export type InboxScopeType = (typeof InboxScope)[keyof typeof InboxScope];

export const InboxWorkspaceQuery = {
  scope: "workspace",
  organization: "organizationId",
  entry: "inboxFrom",
} as const;

type InboxSearchParamsType = Pick<URLSearchParams, "get">;

export function inboxHref(
  path: string,
  scope: InboxScopeType,
  organizationId?: number,
  fromLighthouse = false
) {
  const params = new URLSearchParams({ [InboxWorkspaceQuery.scope]: scope });
  if (organizationId) params.set(InboxWorkspaceQuery.organization, String(organizationId));
  if (fromLighthouse) params.set(InboxWorkspaceQuery.entry, InboxScope.lighthouse);
  return `${path}?${params.toString()}`;
}

export function readInboxScope(search: InboxSearchParamsType): InboxScopeType | null {
  const scope = search.get(InboxWorkspaceQuery.scope);
  return scope === InboxScope.personal ||
    scope === InboxScope.lighthouse ||
    scope === InboxScope.all
    ? scope
    : null;
}

export function readInboxOrganizationId(search: InboxSearchParamsType): number | undefined {
  const id = Number(search.get(InboxWorkspaceQuery.organization));
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

export function isLighthouseInbox(pathname: string, search: InboxSearchParamsType): boolean {
  if (pathname !== "/notifications" && !/^\/messages(?:\/|$)/.test(pathname)) return false;
  const scope = readInboxScope(search);
  return (
    scope === InboxScope.lighthouse ||
    (scope === InboxScope.all && search.get(InboxWorkspaceQuery.entry) === InboxScope.lighthouse)
  );
}

export function getInboxRoomOrganization(
  room: Pick<ChatRoomType, "cohortId"> | undefined,
  cohortOrganizations: ReadonlyMap<number, number>
) {
  return room ? cohortOrganizations.get(room.cohortId) : undefined;
}

export function roomListHref(search: InboxSearchParamsType) {
  const scope = readInboxScope(search);
  if (!scope || scope === InboxScope.all) return "/messages";
  return inboxHref(
    "/messages",
    scope,
    readInboxOrganizationId(search),
    scope === InboxScope.lighthouse ||
      search.get(InboxWorkspaceQuery.entry) === InboxScope.lighthouse
  );
}
