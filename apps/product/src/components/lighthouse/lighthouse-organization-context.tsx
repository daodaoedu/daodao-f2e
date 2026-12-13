"use client";

import {
  defaultSwrConfig,
  type LighthouseOrganizationType,
  SwrConfigProvider,
  updateLighthousePreferences,
  useLighthouseCohort,
  useLighthouseOrganizations,
  useLighthousePreferences,
} from "@daodao/api";
import { useAuth } from "@daodao/auth";
import { useTranslations } from "@daodao/i18n";
import { usePathname, useRouter } from "@daodao/i18n/navigation";
import { DialogManagerProvider } from "@daodao/ui/components/animate-ui/components/radix/dialog-manager";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { PortalScopeProvider } from "@daodao/ui/components/portal-scope";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@daodao/ui/components/select";
import { useNavigationBlocker } from "@daodao/ui/hooks/navigation-blocker";
import { Bell, MessageCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { LIGHTHOUSE_COHORT_ENTRY } from "@/constants/lighthouse-cohort-entry";
import { InboxScope, inboxHref } from "@/lib/inbox-workspace";
import {
  createLighthousePreferenceWriter,
  interceptLighthouseTraversal,
  isRecoverableLighthouseQueryError,
  type LighthouseTraversalEventType,
  lighthouseGuardEntryLeaveDelta,
  lighthouseGuardEntryStep,
  lighthouseOrganizationHref,
  lighthouseOrganizationPathId,
  lighthouseReplacedEntryIndex,
  lighthouseRouterHref,
  lighthouseScopedHistoryRestore,
  resolveLighthouseOrganization,
  shouldSaveLighthouseOrganization,
} from "@/utils/lighthouse-organization";
import { CohortErrorState } from "./cohort-error-state";
import { ConfirmDialog } from "./confirm-dialog";

const HISTORY_TRAVERSAL_TIMEOUT_MS = 1000;

type Guard = { dirty: boolean; busy: boolean };
type OrganizationContextValue = {
  organization?: LighthouseOrganizationType;
  organizationsQuery: ReturnType<typeof useLighthouseOrganizations>;
  href: (href: string, organizationId?: number) => string;
  registerGuard: (key: symbol, guard?: Guard) => void;
  statusContent: ReactNode;
  preserveDrafts: boolean;
  cohortFromOverview: boolean;
};
const OrganizationContext = createContext<OrganizationContextValue | null>(null);

/** A fresh SWR cache for each authenticated account prevents cross-account private data reuse. */
export function LighthouseOrganizationProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading, authCheckUnavailable, refreshAuth } = useAuth();
  const t = useTranslations("lighthouse");
  const cacheConfig = useMemo(
    () => ({
      ...defaultSwrConfig,
      // Recheck access after returning to a tab; cached memberships can be revoked elsewhere.
      revalidateOnFocus: true,
      keepPreviousData: false,
      provider: () => new Map(),
    }),
    []
  );
  if (isLoading) return <p className="px-5 py-12 text-sm">{t("loading")}</p>;
  if (authCheckUnavailable)
    return (
      <CohortErrorState
        message={t("load_failed")}
        retryLabel={t("retry")}
        onRetry={() => void refreshAuth()}
      />
    );
  if (!isAuthenticated || !user) return null;
  return (
    <SwrConfigProvider key={user.id} value={cacheConfig}>
      <OrganizationState key={user.id}>{children}</OrganizationState>
    </SwrConfigProvider>
  );
}

/** Shared state for all Lighthouse pages, including authorized cohort deep links. */
function OrganizationState({ children }: { children: ReactNode }) {
  const t = useTranslations("lighthouse");
  const app = useTranslations("app_product");
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const organizationsQuery = useLighthouseOrganizations();
  const preferences = useLighthousePreferences();
  const resourceMatch = pathname.match(/^\/lighthouse\/programs\/(\d+)\/cohorts\/(\d+)(?:\/|$)/);
  const cohortFromOverview =
    resourceMatch !== null &&
    search.get(LIGHTHOUSE_COHORT_ENTRY.queryKey) === LIGHTHOUSE_COHORT_ENTRY.overview;
  const cohort = useLighthouseCohort(
    resourceMatch ? Number(resourceMatch[1]) : undefined,
    resourceMatch ? Number(resourceMatch[2]) : undefined
  );
  const resourceOrganizationId = resourceMatch ? cohort.data?.data.organizationId : undefined;
  const requested = lighthouseOrganizationPathId(pathname);
  const organizations = organizationsQuery.organizations ?? [];
  const resolution = resolveLighthouseOrganization(
    organizations,
    requested,
    preferences.data?.data.organizationId ?? null,
    resourceOrganizationId
  );
  const preserveDrafts = Boolean(
    resolution.status === "ready" &&
      organizationsQuery.data &&
      (organizationsQuery.error || (resourceMatch && cohort.error)) &&
      (!organizationsQuery.error || isRecoverableLighthouseQueryError(organizationsQuery.error)) &&
      (!resourceMatch || !cohort.error || isRecoverableLighthouseQueryError(cohort.error)) &&
      !organizationsQuery.validationError &&
      (!resourceMatch || !cohort.validationError)
  );
  const ready =
    !organizationsQuery.isLoading &&
    (!organizationsQuery.error || preserveDrafts) &&
    !organizationsQuery.validationError &&
    Boolean(organizationsQuery.data) &&
    (resourceMatch ? Boolean(cohort.data) : requested !== null || Boolean(preferences.data));
  const organizationId =
    ready && resolution.status === "ready" ? resolution.organizationId : undefined;
  const organization = organizations.find((item) => item.id === organizationId);
  const guards = useRef(new Map<symbol, Guard>());
  const [blocked, setBlocked] = useState(false);
  const [writing, setWriting] = useState(false);
  const { setIsBlocked } = useNavigationBlocker();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const mounted = useRef(true);
  const preferenceMutation = useRef(preferences.mutate);
  preferenceMutation.current = preferences.mutate;
  const writer = useRef<ReturnType<typeof createLighthousePreferenceWriter> | null>(null);
  useEffect(() => {
    mounted.current = true;
    const accountWriter = createLighthousePreferenceWriter(async (id) => {
      const response = await updateLighthousePreferences(id);
      if (response.error) throw response.error;
      if (mounted.current) await preferenceMutation.current(response.data, { revalidate: false });
    });
    writer.current = accountWriter;
    return () => {
      mounted.current = false;
      accountWriter.dispose();
    };
  }, []);
  const historyIndex = useRef(0);
  const historySource = useRef<{ href: string; state: unknown } | null>(null);
  const pendingHistoryDelta = useRef<number | null>(null);
  const pendingNavigationKey = useRef<string | null>(null);
  const restoringHistory = useRef(false);
  const allowingHistory = useRef(false);
  const guardEntryActive = useRef(false);
  const guardEntryTraversing = useRef(false);
  const syncGuardEntry = useRef<(() => void) | null>(null);
  const [dirty, setDirty] = useState(false);

  const registerGuard = useCallback((key: symbol, guard?: Guard) => {
    if (guard) guards.current.set(key, guard);
    else guards.current.delete(key);
    const values = [...guards.current.values()];
    setBlocked(values.some((item) => item.dirty || item.busy));
    setDirty(values.some((item) => item.dirty));
    setWriting(values.some((item) => item.busy));
  }, []);

  useEffect(() => {
    setIsBlocked(blocked);
    return () => setIsBlocked(false);
  }, [blocked, setIsBlocked]);

  const href = useCallback(
    (value: string, id = organizationId) => lighthouseOrganizationHref(value, id),
    [organizationId]
  );
  const navigate = useCallback(
    (value: string) => {
      if ([...guards.current.values()].some((item) => item.busy)) return;
      pendingHistoryDelta.current = null;
      pendingNavigationKey.current = null;
      if ([...guards.current.values()].some((item) => item.dirty)) setPendingHref(value);
      else router.push(value);
    },
    [router]
  );

  useEffect(() => {
    const indexKey = "__lighthouseOrganizationHistoryIndex";
    const scopeKey = "__lighthouseOrganizationHistoryScope";
    const historyScope = crypto.randomUUID();
    restoringHistory.current = false;
    allowingHistory.current = false;
    pendingHistoryDelta.current = null;
    pendingNavigationKey.current = null;
    guardEntryActive.current = false;
    guardEntryTraversing.current = false;
    setPendingHref(null);
    const originalPush = window.history.pushState;
    const originalReplace = window.history.replaceState;
    const rememberSource = () => {
      historySource.current = {
        href: `${window.location.pathname}${window.location.search}${window.location.hash}`,
        state: window.history.state,
      };
    };
    const stateRecord = (state: unknown): Record<string, unknown> =>
      state !== null && typeof state === "object" ? (state as Record<string, unknown>) : {};
    // A reload or provider remount starts a new scope; old numeric markers are unrelated.
    historyIndex.current = 0;
    originalReplace.call(
      window.history,
      {
        ...stateRecord(window.history.state),
        [indexKey]: historyIndex.current,
        [scopeKey]: historyScope,
      },
      ""
    );
    rememberSource();
    const taggedPush: History["pushState"] = (
      data: unknown,
      unused: string,
      url?: string | URL | null
    ) => {
      if (guardEntryActive.current) {
        // A real navigation takes over the extra entry, so Back never revisits the same page.
        guardEntryActive.current = false;
        originalReplace.call(
          window.history,
          { ...stateRecord(data), [indexKey]: historyIndex.current, [scopeKey]: historyScope },
          unused,
          url
        );
        rememberSource();
        return;
      }
      const nextIndex = historyIndex.current + 1;
      originalPush.call(
        window.history,
        { ...stateRecord(data), [indexKey]: nextIndex, [scopeKey]: historyScope },
        unused,
        url
      );
      historyIndex.current = nextIndex;
      rememberSource();
    };
    const taggedReplace: History["replaceState"] = (
      data: unknown,
      unused: string,
      url?: string | URL | null
    ) => {
      const entry = stateRecord(window.history.state);
      originalReplace.call(
        window.history,
        {
          ...stateRecord(data),
          [indexKey]: lighthouseReplacedEntryIndex(
            { scope: entry[scopeKey], index: entry[indexKey] },
            historyScope,
            historyIndex.current
          ),
          [scopeKey]: historyScope,
        },
        unused,
        url
      );
      rememberSource();
    };
    window.history.pushState = taggedPush;
    window.history.replaceState = taggedReplace;
    syncGuardEntry.current = () => {
      const step = lighthouseGuardEntryStep({
        dirty: [...guards.current.values()].some((item) => item.dirty),
        active: guardEntryActive.current,
        traversing: guardEntryTraversing.current,
      });
      if (step === "add") {
        const nextIndex = historyIndex.current + 1;
        originalPush.call(
          window.history,
          {
            ...stateRecord(window.history.state),
            [indexKey]: nextIndex,
            [scopeKey]: historyScope,
          },
          ""
        );
        historyIndex.current = nextIndex;
        guardEntryActive.current = true;
        rememberSource();
      } else if (step === "remove") {
        guardEntryActive.current = false;
        guardEntryTraversing.current = true;
        restoringHistory.current = true;
        historyIndex.current -= 1;
        window.history.go(-1);
      }
    };
    const onBack = (event: PopStateEvent) => {
      const targetState = stateRecord(event.state);
      const targetIndex = targetState[indexKey];
      const targetScope = targetState[scopeKey];
      if (restoringHistory.current) {
        restoringHistory.current = false;
        event.stopImmediatePropagation();
        if (guardEntryTraversing.current) {
          guardEntryTraversing.current = false;
          rememberSource();
          syncGuardEntry.current?.();
        }
        return;
      }
      if (
        allowingHistory.current ||
        ![...guards.current.values()].some((item) => item.dirty || item.busy)
      ) {
        allowingHistory.current = false;
        if (targetScope === historyScope && typeof targetIndex === "number")
          historyIndex.current = targetIndex;
        rememberSource();
        return;
      }
      const target = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      const restore = lighthouseScopedHistoryRestore(historyIndex.current, historyScope, {
        scope: targetScope,
        index: targetIndex,
      });
      event.stopImmediatePropagation();
      if (restore.kind === "traverse") {
        restoringHistory.current = true;
        // Known entries keep their original state when the page is restored.
        window.history.go(-restore.delta);
        pendingNavigationKey.current = null;
        pendingHistoryDelta.current = lighthouseGuardEntryLeaveDelta(
          restore.delta,
          guardEntryActive.current
        );
      } else {
        // An unmarked outside entry has no reliable direction or distance. Restore
        // the source in place, then use the captured target only after confirmation.
        restoringHistory.current = false;
        pendingHistoryDelta.current = null;
        const source = historySource.current;
        if (source) originalReplace.call(window.history, source.state, "", source.href);
      }
      if (![...guards.current.values()].some((item) => item.busy)) {
        setPendingHref(lighthouseRouterHref(target));
      }
    };
    const browserNavigation = (
      window as unknown as {
        navigation?: EventTarget & {
          traverseTo: (key: string) => unknown;
          currentEntry?: { index: number } | null;
        };
      }
    ).navigation;
    const onNavigate = (event: Event) => {
      // Our own restore and cleanup traversals must never reopen the confirmation.
      if (restoringHistory.current) return;
      const values = [...guards.current.values()];
      const decision = interceptLighthouseTraversal(
        event as LighthouseTraversalEventType,
        {
          dirty: values.some((item) => item.dirty),
          busy: values.some((item) => item.busy),
        },
        allowingHistory.current
      );
      if (decision?.kind !== "confirm") return;
      const destinationIndex = (event as unknown as { destination?: { index?: number } })
        .destination?.index;
      const currentIndex = browserNavigation?.currentEntry?.index;
      const delta =
        typeof destinationIndex === "number" && typeof currentIndex === "number"
          ? destinationIndex - currentIndex
          : null;
      if (delta !== null && guardEntryActive.current && delta === -1) {
        // The destination is this page's own entry, so the key alone would never leave it.
        pendingHistoryDelta.current = lighthouseGuardEntryLeaveDelta(delta, true);
        pendingNavigationKey.current = null;
      } else {
        pendingHistoryDelta.current = null;
        pendingNavigationKey.current = decision.key;
      }
      setPendingHref(decision.href);
    };
    browserNavigation?.addEventListener("navigate", onNavigate);
    window.addEventListener("popstate", onBack, true);
    syncGuardEntry.current();
    return () => {
      syncGuardEntry.current = null;
      browserNavigation?.removeEventListener("navigate", onNavigate);
      window.removeEventListener("popstate", onBack, true);
      if (window.history.pushState === taggedPush) window.history.pushState = originalPush;
      if (window.history.replaceState === taggedReplace)
        window.history.replaceState = originalReplace;
    };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: dirty is the trigger; the callback reads current guards.
  useEffect(() => {
    syncGuardEntry.current?.();
  }, [dirty]);

  useEffect(() => {
    if (!organizationId) return;
    if (resourceMatch) {
      if (search.has("organizationId")) {
        router.replace(
          href(`${pathname}?${search.toString()}${window.location.hash}`, organizationId)
        );
      }
      return;
    }
    if (requested !== String(organizationId)) {
      router.replace(
        href(`${pathname}?${search.toString()}${window.location.hash}`, organizationId)
      );
    }
  }, [organizationId, requested, pathname, search, router, href, resourceMatch]);

  useEffect(() => {
    if (
      shouldSaveLighthouseOrganization(pathname, organizationId) &&
      organizationId &&
      preferences.data &&
      preferences.data.data.organizationId !== organizationId
    ) {
      writer.current?.request(organizationId);
    }
  }, [organizationId, pathname, preferences.data]);

  useEffect(() => {
    const retry = () => {
      if (
        shouldSaveLighthouseOrganization(pathname, organizationId) &&
        organizationId &&
        document.visibilityState === "visible"
      )
        writer.current?.request(organizationId);
    };
    window.addEventListener("focus", retry);
    return () => window.removeEventListener("focus", retry);
  }, [organizationId, pathname]);

  const hasError =
    organizationsQuery.error ||
    organizationsQuery.validationError ||
    (resourceMatch
      ? cohort.error || cohort.validationError
      : requested === null && (preferences.error || preferences.validationError));
  let unavailableMessage = "organization_unavailable";
  if (resolution.status === "empty") {
    unavailableMessage =
      organizations.length > 0 ? "organization_all_suspended" : "organization_not_enabled";
  }
  let content: ReactNode = null;
  if (hasError)
    content = (
      <CohortErrorState
        message={t("load_failed")}
        retryLabel={t("retry")}
        onRetry={() => {
          void organizationsQuery.mutate();
          void preferences.mutate();
          void cohort.mutate();
        }}
      />
    );
  else if (!ready)
    content = (
      <p className="px-5 py-12 text-sm text-[#5A7B79]" aria-live="polite">
        {t("loading")}
      </p>
    );
  else if (!organization)
    content = (
      <div className="px-5 py-12">
        <p role="alert" className="text-sm text-[#5A7B79]">
          {t(unavailableMessage)}
        </p>
      </div>
    );

  const value = useMemo(
    () => ({
      organization,
      organizationsQuery,
      href,
      registerGuard,
      statusContent: content,
      preserveDrafts,
      cohortFromOverview,
    }),
    [
      organization,
      organizationsQuery,
      href,
      registerGuard,
      content,
      preserveDrafts,
      cohortFromOverview,
    ]
  );

  return (
    <OrganizationContext.Provider value={value}>
      <div
        onClickCapture={(event) => {
          if (writing && event.target instanceof Element && event.target.closest("a[href]")) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <div className="border-b border-[#CDEBE8] bg-white px-5 py-3 md:ml-64 md:px-10">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              {organizations.length > 1 ||
              (!organization && organizations.some((item) => item.status === "active")) ? (
                <Select
                  value={organizationId ? String(organizationId) : ""}
                  disabled={writing}
                  onValueChange={(id) =>
                    navigate(href(resourceMatch ? "/lighthouse" : pathname, Number(id)))
                  }
                >
                  <SelectTrigger
                    aria-label={t("organization_switch")}
                    className="w-full max-w-sm border-[#CDEBE8]"
                  >
                    <SelectValue placeholder={t("organization_switch")} />
                  </SelectTrigger>
                  <SelectContent>
                    {organizations.map((item) => (
                      <SelectItem
                        key={item.id}
                        value={String(item.id)}
                        disabled={item.status !== "active"}
                      >
                        {item.name}
                        {item.status !== "active" ? ` (${t("organization_suspended")})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="truncate text-sm font-medium text-[#0D3036]">{organization?.name}</p>
              )}
            </div>
            {Boolean(organizationId) && (
              <div className="flex shrink-0 items-center gap-1">
                <CustomLink
                  href={inboxHref("/messages", InboxScope.lighthouse, organizationId, true)}
                  aria-label={app("nav_messages")}
                  title={app("nav_messages")}
                  className="grid size-11 place-items-center rounded-lg text-[#456B68] hover:bg-[#EDF8F6] focus-visible:outline-2 focus-visible:outline-logo-cyan"
                >
                  <MessageCircle className="size-5" aria-hidden="true" />
                </CustomLink>
                <CustomLink
                  href={inboxHref("/notifications", InboxScope.lighthouse, organizationId, true)}
                  aria-label={app("nav_notifications")}
                  title={app("nav_notifications")}
                  className="grid size-11 place-items-center rounded-lg text-[#456B68] hover:bg-[#EDF8F6] focus-visible:outline-2 focus-visible:outline-logo-cyan"
                >
                  <Bell className="size-5" aria-hidden="true" />
                </CustomLink>
              </div>
            )}
          </div>
        </div>
        {children}
      </div>
      <ConfirmDialog
        open={pendingHref !== null}
        title={t("organization_unsaved_title")}
        description={t("organization_unsaved_description")}
        confirmLabel={t("organization_discard")}
        onOpenChange={(open) => {
          if (!open) {
            pendingHistoryDelta.current = null;
            setPendingHref(null);
          }
        }}
        onConfirm={() => {
          if (!pendingHref || writing) return;
          const destination = pendingHref;
          setPendingHref(null);
          const delta = pendingHistoryDelta.current;
          const navigationKey = pendingNavigationKey.current;
          pendingHistoryDelta.current = null;
          pendingNavigationKey.current = null;
          const navigation = (
            window as unknown as { navigation?: { traverseTo: (key: string) => unknown } }
          ).navigation;
          // The user already chose to discard, so leaving must not raise a second prompt.
          if ((navigationKey && navigation) || delta !== null) {
            flushSync(() => setIsBlocked(false));
          }
          if (navigationKey && navigation) {
            guardEntryActive.current = false;
            allowingHistory.current = true;
            navigation.traverseTo(navigationKey);
          } else if (delta !== null) {
            const hadGuardEntry = guardEntryActive.current;
            let left = false;
            const markLeft = () => {
              left = true;
            };
            window.addEventListener("beforeunload", markLeft, { once: true });
            window.addEventListener("popstate", markLeft, { once: true });
            guardEntryActive.current = false;
            allowingHistory.current = true;
            window.history.go(delta);
            // A traversal with no reachable entry is a silent no-op and fires neither event, so
            // send the user to the organization home instead of stranding them on the discarded form.
            window.setTimeout(() => {
              window.removeEventListener("beforeunload", markLeft);
              window.removeEventListener("popstate", markLeft);
              if (left) return;
              allowingHistory.current = false;
              guardEntryActive.current = hadGuardEntry;
              router.push(href("/lighthouse"));
            }, HISTORY_TRAVERSAL_TIMEOUT_MS);
          } else router.push(lighthouseRouterHref(destination));
        }}
      />
    </OrganizationContext.Provider>
  );
}

/** Read the one organization selected by the shell; consumers never choose the first membership. */
export function useLighthouseOrganization() {
  const value = useContext(OrganizationContext);
  if (!value) throw new Error("Lighthouse organization provider is missing");
  return value;
}

/** Keep org switching and existing CustomLink navigation aware of dirty or writing forms. */
export function useLighthouseOrganizationGuard(dirty: boolean, busy = false) {
  const { registerGuard } = useLighthouseOrganization();
  const key = useRef(Symbol("organization-form"));
  useEffect(() => {
    registerGuard(key.current, { dirty, busy });
    return () => registerGuard(key.current);
  }, [dirty, busy, registerGuard]);
}

/** Keep the navigation available while withholding stale or unauthorized page content. */
export function LighthouseOrganizationContent({ children }: { children: ReactNode }) {
  const { organization, statusContent, preserveDrafts } = useLighthouseOrganization();
  const t = useTranslations("lighthouse");
  const pathname = usePathname();
  // The legacy template entry also serves cohort leaders without organization membership.
  // TemplatesManager limits this entry to the separately authorized resource bindings.
  if (pathname === "/lighthouse/templates" && !organization) {
    return <DialogManagerProvider>{children}</DialogManagerProvider>;
  }
  return (
    <>
      {statusContent}
      <div key={organization?.id} hidden={Boolean(statusContent)} inert={Boolean(statusContent)}>
        {!statusContent || preserveDrafts ? (
          <PortalScopeProvider
            suspended={Boolean(statusContent)}
            feedback={statusContent}
            label={t("load_failed")}
          >
            <DialogManagerProvider>{children}</DialogManagerProvider>
          </PortalScopeProvider>
        ) : null}
      </div>
    </>
  );
}
