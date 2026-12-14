"use client";

import { useTranslations } from "@daodao/i18n";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { cn } from "@daodao/ui/lib/utils";
import { UserRound } from "lucide-react";
import type { useInboxWorkspaces } from "@/hooks/use-inbox-workspaces";
import { InboxScope, type InboxScopeType, inboxHref } from "@/lib/inbox-workspace";
import { LighthouseIcon } from "./sidebar/constant";

interface IInboxWorkspaceTabsProps {
  path: string;
  scope: InboxScopeType;
  workspace: ReturnType<typeof useInboxWorkspaces>;
  allowAll?: boolean;
  iconOnly?: boolean;
}

export function InboxWorkspaceTabs({
  path,
  scope,
  workspace,
  allowAll,
  iconOnly,
}: IInboxWorkspaceTabsProps) {
  const t = useTranslations("app_product");
  if (!workspace.organization) return null;

  const tabs = allowAll
    ? [InboxScope.personal, InboxScope.lighthouse, InboxScope.all]
    : [InboxScope.personal, InboxScope.lighthouse];
  const { organization, organizations, fromLighthouse } = workspace;

  return (
    <div className="space-y-2">
      {fromLighthouse && (
        <CustomLink
          href={`/lighthouse/o/${organization.id}`}
          className="inline-flex min-h-9 items-center text-xs font-medium text-[#0D7773] underline-offset-4 hover:underline"
        >
          {t("inbox_back_to_lighthouse", { organization: organization.name })}
        </CustomLink>
      )}
      <nav aria-label={t("inbox_workspace_label")} className="flex flex-wrap gap-1.5">
        {tabs.map((tab) => {
          const label = t(`inbox_scope_${tab}`);
          const Icon = tab === InboxScope.personal ? UserRound : LighthouseIcon;
          const showIcon = iconOnly && tab !== InboxScope.all;
          return (
            <CustomLink
              key={tab}
              href={inboxHref(path, tab, organization.id, fromLighthouse)}
              aria-current={tab === scope ? "page" : undefined}
              aria-label={showIcon ? label : undefined}
              title={showIcon ? label : undefined}
              className={cn(
                "inline-flex items-center justify-center rounded-lg text-sm font-medium focus-visible:outline-2 focus-visible:outline-logo-cyan",
                showIcon ? "size-11" : "min-h-9 px-3",
                tab === scope ? "bg-[#D2F0EB] text-[#0D5B59]" : "text-[#456B68] hover:bg-[#EDF8F6]"
              )}
            >
              {showIcon ? <Icon className="size-5" aria-hidden="true" /> : label}
            </CustomLink>
          );
        })}
      </nav>
      {scope === InboxScope.lighthouse && organizations.length > 1 && (
        <nav aria-label={t("inbox_organization_label")} className="flex flex-wrap gap-x-3 gap-y-1">
          {organizations.map(({ id, name }) => (
            <CustomLink
              key={id}
              href={inboxHref(path, scope, id, fromLighthouse)}
              aria-current={id === organization.id ? "page" : undefined}
              className={cn(
                "py-1 text-xs text-[#456B68] hover:underline",
                id === organization.id && "font-semibold text-[#0D5B59] underline"
              )}
            >
              {name}
            </CustomLink>
          ))}
        </nav>
      )}
      {scope === InboxScope.lighthouse && organizations.length === 1 && (
        <p className="text-xs text-[#456B68]">{organization.name}</p>
      )}
    </div>
  );
}
