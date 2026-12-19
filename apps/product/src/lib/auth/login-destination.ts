export function getProductLoginDestination(destination: string, locale: string): string {
  if (!/^\/(?:(?:zh-TW|en)\/?)?$/.test(destination)) return destination;

  const language = /^\/(en|zh-TW)/.exec(destination)?.[1] ?? locale;
  return `/${language}/auth/landing`;
}
