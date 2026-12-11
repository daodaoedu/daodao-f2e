import { setRequestLocale } from "@daodao/i18n/server";
import { LighthouseSampleCohort } from "@/components/lighthouse/lighthouse-demo-preview";
import { LighthouseWorkspaceDemo } from "@/components/lighthouse/lighthouse-demo-visibility";
import { lighthouseSampleSection } from "@/components/lighthouse/lighthouse-sample-paths";

export default async function LighthouseWorkspaceSamplePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const [{ locale }, { view }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  return (
    <LighthouseWorkspaceDemo showHiddenMessage>
      <LighthouseSampleCohort section={lighthouseSampleSection(view)} />
    </LighthouseWorkspaceDemo>
  );
}
