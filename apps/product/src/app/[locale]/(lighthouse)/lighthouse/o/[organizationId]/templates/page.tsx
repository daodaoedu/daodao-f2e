import { LighthouseSampleTemplates } from "@/components/lighthouse/lighthouse-demo-preview";
import { LighthouseWorkspaceDemo } from "@/components/lighthouse/lighthouse-demo-visibility";
import { TemplatesManager } from "@/components/lighthouse/templates-manager";

export default function LighthouseTemplatesPage() {
  return (
    <TemplatesManager
      sampleTemplates={
        <LighthouseWorkspaceDemo>
          <LighthouseSampleTemplates />
        </LighthouseWorkspaceDemo>
      }
    />
  );
}
