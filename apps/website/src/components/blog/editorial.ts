export const editorialSeries = ["all", "insights", "interviews", "build"] as const;
export type EditorialSeriesType = (typeof editorialSeries)[number];
type EditorialArticleType = {
  id: string;
  publishedAt: string;
  tags: string[];
  title: string;
  description: string;
  body: string;
};

export function articleSeries(tags: readonly string[]): Exclude<EditorialSeriesType, "all"> {
  if (tags.includes("People in Practice")) return "interviews";
  if (tags.includes("Build in Public")) return "build";
  return "insights";
}

export function articlesInSeries<T extends EditorialArticleType>(
  articles: readonly T[],
  series: EditorialSeriesType
): T[] {
  return articles
    .filter((article) => series === "all" || articleSeries(article.tags) === series)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
}

export function filterEditorialArticles<T extends EditorialArticleType>(
  articles: readonly T[],
  tag: string | null,
  query: string,
  locale: string
): T[] {
  const normalizedQuery = query.trim().toLocaleLowerCase(locale);
  return articles.filter((article) => {
    const searchable = [article.title, article.description, article.body, ...article.tags]
      .join(" ")
      .toLocaleLowerCase(locale);
    return (!tag || article.tags.includes(tag)) &&
      (!normalizedQuery || searchable.includes(normalizedQuery));
  });
}

export function editorialFeed<T extends EditorialArticleType>(
  sortedArticles: readonly T[],
  featureEnabled: boolean
): Array<{ kind: "article" | "feature"; article: T }> {
  const items: Array<{ kind: "article" | "feature"; article: T }> = sortedArticles.map(
    (article) => ({ kind: "article", article })
  );
  if (!featureEnabled) return items;
  // Keep the newest two posts in chronological order. Feature an interview only
  // if it is not already shown above the editorial module.
  const index = sortedArticles.findIndex(
    (article, position) => position >= 2 && articleSeries(article.tags) === "interviews"
  );
  if (index < 0) return items;
  const featured = sortedArticles[index];
  if (!featured) return items;
  items.splice(index, 1);
  items.splice(2, 0, { kind: "feature", article: featured });
  return items;
}

