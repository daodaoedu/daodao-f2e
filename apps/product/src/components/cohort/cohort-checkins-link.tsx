import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { Users } from "lucide-react";
import { HOME_TAB_PATHS } from "@/constants/home-navigation";

export function CohortCheckinsLink({
  cohortId,
  viewAll = false,
}: {
  cohortId: number;
  viewAll?: boolean;
}) {
  const t = useTranslations("cohort");
  const href = { pathname: HOME_TAB_PATHS.inspire, query: { spaces: `cohort:${cohortId}` } };
  if (viewAll) {
    return (
      <CustomLink
        href={href}
        className="shrink-0 py-1 text-sm font-medium text-text-dark underline underline-offset-4"
      >
        {t("view_all_checkins")}
      </CustomLink>
    );
  }
  return (
    <Button asChild size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs">
      <CustomLink href={href}>
        <Users className="size-3.5" aria-hidden="true" />
        {t("view_cohort_checkins")}
      </CustomLink>
    </Button>
  );
}
