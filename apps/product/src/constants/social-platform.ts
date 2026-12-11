/**
 * 社群媒體平台運行時常數
 */
export const SocialPlatform = {
  instagram: "instagram",
  threads: "threads",
  x: "x",
  linkedin: "linkedin",
  website: "website",
  github: "github",
} as const;

/**
 * 社群媒體平台類型
 */
export type SocialPlatform = (typeof SocialPlatform)[keyof typeof SocialPlatform];
