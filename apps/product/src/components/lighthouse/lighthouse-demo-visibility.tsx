"use client";

import { useAuth } from "@daodao/auth";
import { useTranslations } from "@daodao/i18n";
import { usePathname, useRouter } from "@daodao/i18n/navigation";
import { getStorage, getStorageKey, StorageEnum } from "@daodao/shared";
import { Button } from "@daodao/ui/components/button";
import { toast } from "@daodao/ui/components/sonner";
import { Switch } from "@daodao/ui/components/switch";
import { Eye, EyeOff } from "lucide-react";
import { createContext, type ReactNode, useContext, useEffect, useId, useState } from "react";
import { useLighthouseOrganization } from "./lighthouse-organization-context";
import { lighthouseSampleHref } from "./lighthouse-sample-paths";

const storageKey = StorageEnum.LighthouseDemoHidden;
const DemoVisibilityContext = createContext<{
  hidden: boolean;
  setHidden: (hidden: boolean) => void;
} | null>(null);

export function LighthouseDemoVisibilityProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const viewerId = user ? String(user.id) : null;
  const [preference, setPreference] = useState<{ viewerId: string; hidden: boolean }>();

  useEffect(() => {
    if (viewerId === null) return;
    const storage = getStorage<Record<string, boolean>>(storageKey);
    const syncPreference = () =>
      setPreference({ viewerId, hidden: storage.get()?.[viewerId] === true });
    function onStorage(event: StorageEvent) {
      if (event.key === getStorageKey(storageKey) || event.key === null) syncPreference();
    }
    syncPreference();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [viewerId]);

  function setHidden(hidden: boolean) {
    if (viewerId === null) return;
    const storage = getStorage<Record<string, boolean>>(storageKey);
    storage.set({ ...storage.get(), [viewerId]: hidden });
    setPreference({ viewerId, hidden });
  }

  const value =
    preference && preference.viewerId === viewerId
      ? { hidden: preference.hidden, setHidden }
      : null;

  return <DemoVisibilityContext.Provider value={value}>{children}</DemoVisibilityContext.Provider>;
}

export function useLighthouseDemoVisible() {
  return useContext(DemoVisibilityContext)?.hidden === false;
}

export function LighthouseDemoVisibilityControl({
  className,
  contextual = false,
}: {
  className?: string;
  contextual?: boolean;
}) {
  const visibility = useContext(DemoVisibilityContext);
  const t = useTranslations("lighthouse");
  const pathname = usePathname();
  const router = useRouter();
  const { href } = useLighthouseOrganization();
  if (!visibility) return null;

  const { hidden, setHidden } = visibility;
  function toggle() {
    setHidden(!hidden);
    if (!hidden && contextual) {
      toast.success(t("demo_content_hidden"), { description: t("demo_content_restore_hint") });
      if (pathname === href(lighthouseSampleHref())) router.replace(href("/lighthouse"));
    }
  }

  return (
    <Button type="button" variant="ghost" size="sm" className={className} onClick={toggle}>
      {hidden ? (
        <Eye className="size-4" aria-hidden="true" />
      ) : (
        <EyeOff className="size-4" aria-hidden="true" />
      )}
      {t(hidden ? "demo_content_show" : "demo_content_hide")}
    </Button>
  );
}

export function LighthouseDemoVisibilitySwitch() {
  const visibility = useContext(DemoVisibilityContext);
  const t = useTranslations("lighthouse");
  const switchId = useId();
  if (!visibility) return null;

  return (
    <label
      htmlFor={switchId}
      className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium"
    >
      {t("demo_content_show")}
      <Switch
        id={switchId}
        checked={!visibility.hidden}
        onCheckedChange={(shown) => visibility.setHidden(!shown)}
      />
    </label>
  );
}

export function LighthouseWorkspaceDemo({
  children,
  showHiddenMessage = false,
}: {
  children: ReactNode;
  showHiddenMessage?: boolean;
}) {
  const visibility = useContext(DemoVisibilityContext);
  const t = useTranslations("lighthouse");
  if (!visibility) return null;
  if (!visibility.hidden) return children;
  if (!showHiddenMessage) return null;

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-10 md:px-10">
      <h1 className="text-2xl font-semibold">{t("demo_content_hidden")}</h1>
      <LighthouseDemoVisibilityControl className="mt-4" />
    </section>
  );
}
