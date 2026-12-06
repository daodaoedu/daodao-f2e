"use client";

import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import {
  advanceFeatureFlagSelection,
  getFeatureFlags,
  getFeatureFlagsQueryKey,
  resolveFeatureFlags,
} from "./feature-flags";

/** AuthProvider supplies a fresh identity for each verified authentication session. */
export const FeatureFlagSessionContext = createContext<string | null>(null);

/** Effective server decisions only: consumers never infer stage or organization eligibility. */
export const useFeatureFlags = (organizationId?: number) => {
  const session = useContext(FeatureFlagSessionContext);
  const instanceId = useId();
  const [selection, setSelection] = useState({ session, organizationId, revision: 0 });
  const currentSelection = advanceFeatureFlagSelection(selection, session, organizationId);
  // Adjust during render so no stale organization snapshot can commit before an effect runs.
  if (currentSelection !== selection) setSelection(currentSelection);
  const key = useMemo(() => {
    const contextKey = getFeatureFlagsQueryKey(session, organizationId);
    return contextKey ? [...contextKey, instanceId, currentSelection.revision] : null;
  }, [session, organizationId, instanceId, currentSelection.revision]);
  const query = useSWR(
    key,
    async () => {
      const response = await getFeatureFlags(organizationId);
      if (response.error) throw response.error;
      return response.data;
    },
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      keepPreviousData: false,
      revalidateOnMount: true,
      refreshInterval: 0,
      shouldRetryOnError: false,
    }
  );
  const validating = useRef(query.isValidating);
  validating.current = query.isValidating;
  const { mutate } = query;
  useEffect(() => {
    if (!key) return;
    let refreshing = false;
    // SWR 2.3 polling skips errored keys. A single bounded timer must also recover
    // from errors when the app-wide shouldRetryOnError setting is false.
    const timer = setInterval(() => {
      if (
        document.visibilityState !== "visible" ||
        navigator.onLine === false ||
        refreshing ||
        validating.current
      )
        return;
      refreshing = true;
      void mutate().finally(() => {
        refreshing = false;
      });
    }, 30_000);
    return () => clearInterval(timer);
  }, [key, mutate]);
  return resolveFeatureFlags(query.data?.data, !key || query.isLoading || Boolean(query.error));
};

export const useFeatureFlag = (key: string, organizationId?: number): boolean =>
  useFeatureFlags(organizationId)[key] === true;
