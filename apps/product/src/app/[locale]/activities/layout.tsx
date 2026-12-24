import { setRequestLocale } from "@daodao/i18n/server";

export default async function ActivitiesLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return children;
}
