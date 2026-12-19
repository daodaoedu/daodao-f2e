import { setRequestLocale } from "@daodao/i18n/server";
import { Suspense } from "react";
import { ProgramsManager } from "@/components/lighthouse/programs-manager";

export default async function LighthouseProgramsPage({
  params,
  searchParams,
}: PageProps<"/[locale]/lighthouse/o/[organizationId]/programs">) {
  const [{ locale }, { create }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const initialCreate = create === "series" || create === "cohort" ? create : null;
  return (
    // ProgramsManager 讀 ?edit=<cohortId> 展開編輯表單，useSearchParams 需要 Suspense 邊界
    <Suspense fallback={null}>
      <ProgramsManager key={initialCreate ?? "list"} initialCreate={initialCreate} />
    </Suspense>
  );
}
