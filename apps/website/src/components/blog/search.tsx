"use client";
import { Button } from "@daodao/ui/components/button";
import { Image } from "@daodao/ui/components/image";
import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { type BlogLocaleType, blogCopy } from "./copy";
import {
  articleSeries,
  articlesInSeries,
  editorialFeed,
  editorialSeries,
  type EditorialSeriesType,
  filterEditorialArticles,
} from "./editorial";

type BlogSearchArticle = {
  id: string;
  href: string;
  title: string;
  description: string;
  body: string;
  author: string;
  date: string;
  publishedAt: string;
  minutes: number;
  cover?: string;
  coverAlt?: string;
  tags: string[];
};

export function BlogSearch({
  locale,
  articles,
  showEditorialNavigation = true,
}: {
  locale: BlogLocaleType;
  articles: BlogSearchArticle[];
  showEditorialNavigation?: boolean;
}) {
  const [series, setSeries] = useState<EditorialSeriesType>("all");
  const t = blogCopy[locale];
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const placeholder = locale === "en" ? "Search articles" : "搜尋文章標題或內容";
  const closeLabel = locale === "en" ? "Close search" : "關閉搜尋";
  const noResults =
    locale === "en"
      ? "No matching articles. Try another keyword."
      : "沒有找到符合的文章，試試其他關鍵字。";
  const normalizedQuery = query.trim().toLocaleLowerCase(locale);
  const seriesArticles = useMemo(
    () => articlesInSeries(articles, series),
    [articles, series]
  );
  const allTags = useMemo(
    () =>
      [...new Set(seriesArticles.flatMap((article) => article.tags))].sort((a, b) =>
        a.localeCompare(b, locale)
      ),
    [seriesArticles, locale]
  );
  const hasFilters = Boolean(normalizedQuery || activeTag);
  const results = useMemo(
    () => filterEditorialArticles(seriesArticles, activeTag, normalizedQuery, locale),
    [seriesArticles, activeTag, locale, normalizedQuery]
  );
  const items = editorialFeed(
    results,
    showEditorialNavigation && series === "all" && !hasFilters
  );
  const selectSeries = (next: EditorialSeriesType) => {
    setSeries(next);
    setActiveTag(null);
    setQuery("");
    setExpanded(false);
  };
  const toggleTag = (tag: string) =>
    setActiveTag((current) => (current === tag ? null : tag));

  return (
    <section className="blog-intro" aria-label={locale === "en" ? "Articles" : "文章"}>
      {showEditorialNavigation && (
        <nav className="blog-editorial-nav" aria-label={t.editorialNavigation}>
          {editorialSeries.map((item) => (
            <Button
              key={item}
              type="button"
              variant="ghost"
              animation="none"
              className="blog-editorial-tab"
              aria-pressed={series === item}
              onClick={() => selectSeries(item)}
            >
              {t.series[item]}
            </Button>
          ))}
        </nav>
      )}
      {showEditorialNavigation && series === "interviews" && (
        <div className="blog-editorial-intro">
          <h1>{t.series.interviews}</h1>
          <p>{t.interviewIntro}</p>
        </div>
      )}
      <div className="blog-list-controls">
        {allTags.length > 0 && (
          <nav className="blog-tag-filters" aria-label={locale === "en" ? "Filter by tag" : "依標籤篩選文章"}>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="blog-tag-chip"
                aria-pressed={activeTag === tag}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            ))}
          </nav>
        )}
        <div className={`blog-search${expanded ? " is-expanded" : ""}`}>
          {expanded ? (
            <search className="blog-search-expanded">
              <Search aria-hidden="true" />
              <input
                id="article-search"
                className="blog-search-input"
                type="text"
                aria-label={placeholder}
                placeholder={placeholder}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button
                type="button"
                className="blog-search-close"
                aria-label={closeLabel}
                title={closeLabel}
                onClick={() => {
                  setQuery("");
                  setExpanded(false);
                }}
              >
                <X aria-hidden="true" />
              </button>
            </search>
          ) : (
            <button
              type="button"
              className="blog-search-toggle"
              aria-label={locale === "en" ? "Open search" : "搜尋文章"}
              aria-expanded={false}
              onClick={() => setExpanded(true)}
            >
              <Search aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {hasFilters && (
        <p className="blog-search-status" aria-live="polite">
          {results.length === 0 ? noResults : locale === "en" ? `${results.length} results` : `找到 ${results.length} 篇文章`}
        </p>
      )}
      {results.length === 0 && !hasFilters && (
        <p className="blog-empty">{series === "interviews" ? t.interviewEmpty : t.noArticles}</p>
      )}
      {items.map(({ kind, article }) =>
        kind === "feature" ? (
          <aside key={article.id} className="blog-interview-feature" aria-label={t.series.interviews}>
            <div className="blog-interview-heading">
              <h2>{t.series.interviews}</h2>
              <Button
                type="button"
                variant="ghost"
                animation="none"
                className="blog-interview-all"
                onClick={() => selectSeries("interviews")}
              >
                {t.allInterviews} →
              </Button>
            </div>
            <p>{t.interviewIntro}</p>
            <div className="blog-interview-content">
              {article.cover ? (
                <Image
                  src={article.cover}
                  alt={article.coverAlt || ""}
                  width={240}
                  height={160}
                />
              ) : (
                <div className="blog-interview-cover" aria-hidden="true">
                  <span>People<br />in Practice</span>
                </div>
              )}
              <div>
                <p className="blog-by">{article.author}</p>
                <h3><a href={article.href}>{article.title}</a></h3>
                <p>{article.description}</p>
                {article.tags.length > 0 && (
                  <div className="blog-post-tags">
                    {article.tags.map((tag) => (
                      <Button
                        key={tag}
                        type="button"
                        variant="ghost"
                        animation="none"
                        className="blog-tag-chip"
                        aria-pressed={activeTag === tag}
                        onClick={() => toggleTag(tag)}
                      >
                        {tag}
                      </Button>
                    ))}
                  </div>
                )}
                <div className="blog-meta">
                  <time dateTime={article.publishedAt}>{article.date}</time>
                  <span>{article.minutes} {t.minutes}</span>
                </div>
                <a className="blog-interview-read" href={article.href}>{t.readInterview} →</a>
              </div>
            </div>
          </aside>
        ) : (
          <article key={article.id} className={`blog-post ${article.cover ? "blog-post-cover" : ""}`}>
            <div>
              <p className="blog-by">
                {article.author}
                {articleSeries(article.tags) === "interviews" && (
                  <span className="blog-series-label"> · {t.series.interviews}</span>
                )}
              </p>
              <h2>
                <a href={article.href}>{article.title}</a>
              </h2>
              <p>{article.description}</p>
              {article.tags.length > 0 && (
                <div className="blog-post-tags">
                  {article.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className="blog-tag-chip"
                      aria-pressed={activeTag === tag}
                      onClick={() => toggleTag(tag)}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
              <div className="blog-meta">
                <time dateTime={article.publishedAt}>{article.date}</time>
                <span>
                  {article.minutes} {locale === "en" ? "min read" : "分鐘閱讀"}
                </span>
              </div>
            </div>
            {article.cover && (
              <Image
                src={article.cover}
                alt={article.coverAlt || ""}
                width={156}
                height={126}
              />
            )}
          </article>
        )
      )}
    </section>
  );
}

