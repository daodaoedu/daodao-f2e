import type { ResourceData } from "@daodao/api";
import { ShellSvg } from "@daodao/assets";
import { useTranslations } from "@daodao/i18n";
import { format } from "date-fns";
import { ExternalLink } from "lucide-react";
import { toSafeHttpUrl, toVideoEmbedUrl } from "@/utils/safe-url";

interface ResourceIntroductionProps {
  resource: Pick<
    ResourceData,
    "description" | "videoUrl" | "favoriteCount" | "updatedAt" | "createdAt"
  >;
}

export function ResourceIntroduction({ resource }: ResourceIntroductionProps) {
  const t = useTranslations("app_product");
  // 只有 YouTube／Vimeo 單一影片才內嵌；其他 http(s) 網址改成一般外部連結
  const embedUrl = toVideoEmbedUrl(resource.videoUrl);
  const videoLink = embedUrl ? undefined : toSafeHttpUrl(resource.videoUrl);

  return (
    <div className="space-y-10">
      <div className="prose max-w-none whitespace-pre-wrap">{resource.description}</div>
      {embedUrl && (
        <div className="aspect-[1120/633]">
          <iframe
            className="size-full rounded-lg"
            width="560"
            height="315"
            src={embedUrl}
            title="Video player"
            frameBorder="0"
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      )}
      {videoLink && (
        <a
          href={videoLink}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="inline-flex items-center gap-1 text-primary underline underline-offset-4"
        >
          <ExternalLink size={16} />
          {t("resource_video_link")}
        </a>
      )}
      <div className="flex items-center justify-end gap-4">
        <div className="flex items-center gap-1">
          <ShellSvg />
          <span>{resource.favoriteCount}</span>
        </div>
        <time>{format(new Date(resource.updatedAt ?? resource.createdAt), "yyyy/MM/dd")}</time>
      </div>
    </div>
  );
}
