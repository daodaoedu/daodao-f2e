import { Image } from "@daodao/ui/components/image";
import { format, parseISO } from "date-fns";
import { enUS, zhTW } from "date-fns/locale";
import { type BlogArticleType, loadBlog } from "./content";
import { type BlogLocaleType, blogCopy, blogPath } from "./copy";
import { articleOutline, readingMinutes } from "./helpers";
import { BlogMarkdown } from "./markdown";
import { BlogSearch } from "./search";
import { BlogShell, ShareArticle } from "./shell";
import { BlogTelemetry } from "./telemetry";
export function dateLabel(date: string, locale: BlogLocaleType) {
  return format(parseISO(date), locale === "en" ? "MMM d, yyyy" : "yyyy 年 M 月 d 日", {
    locale: locale === "en" ? enUS : zhTW,
  });
}
export async function BlogList({ locale, topic }: { locale: BlogLocaleType; topic?: string }) {
  const data = await loadBlog();
  const entries = data.articles
    .filter((a) => a.metadata.lang === locale && (!topic || a.metadata.topic === topic))
    .sort((a, b) => b.metadata.published_at.localeCompare(a.metadata.published_at));
  return (
    <BlogShell locale={locale} preview={data.preview}>
      <BlogTelemetry locale={locale} />
      <main className="blog-list" id="blog-main" tabIndex={-1}>
        <BlogSearch
          locale={locale}
          showEditorialNavigation={!topic}
          articles={entries.map((article) => {
            const m = article.metadata;
            return {
              id: m.id,
              href: blogPath(locale, m.slug),
              title: m.title,
              description: m.description,
              body: article.body,
              author:
                data.authors.find((author) => author.id === m.author_id)?.name[locale] || "",
              date: dateLabel(m.published_at, locale),
              publishedAt: m.published_at,
              minutes: readingMinutes(article.body),
              tags: m.tags,
              cover: m.cover ? article.assets[m.cover.path] : undefined,
              coverAlt: m.cover?.alt,
            };
          })}
        />
      </main>
    </BlogShell>
  );
}
export async function BlogArticle({
  article,
  locale,
}: {
  article: BlogArticleType;
  locale: BlogLocaleType;
}) {
  const data = await loadBlog();
  const t = blogCopy[locale];
  const m = article.metadata;
  const cover = m.cover;
  const portrait = cover && article.images.find((image) => image.path === cover.path);
  const alternate = data.articles.find((a) => a.metadata.id === m.id && a.metadata.lang !== locale);
  if (m.id === "tera" && cover && portrait) {
    const [credit, intro, ...sections] = article.body.trim().split(/\n[ \t]*\n/);
    const afterwordTitle = locale === "en" ? "Editor’s note" : "編輯後記";
    const body = sections.join("\n\n");
    const afterwordStart = body.lastIndexOf(`\n\n## ${afterwordTitle}\n`);
    const interview = {
      ...article,
      body: afterwordStart < 0 ? body : body.slice(0, afterwordStart),
    };
    const outline = articleOutline(interview.body).filter((heading) => heading.depth === 2);
    const back = locale === "en" ? "Back to all People in Practice" : "返回所有 People in Practice";
    return (
      <BlogShell
        locale={locale}
        preview={data.preview}
        alternate={
          alternate ? blogPath(alternate.metadata.lang, alternate.metadata.slug) : undefined
        }
        layout="tera"
      >
        <BlogTelemetry locale={locale} article={{ id: m.id, slug: m.slug }} />
        <main className="blog-tera" id="blog-main" tabIndex={-1}>
          <a className="blog-back" href={`${blogPath(locale)}?series=interviews`}>
            ← {back}
          </a>
          <article aria-labelledby="tera-title">
            <header className="blog-tera-hero">
              <div>
                <p className="blog-tera-kicker" lang="en">
                  People in Practice
                </p>
                <h1 id="tera-title">{m.title}</h1>
                <p className="blog-tera-intro">{intro}</p>
                <p className="blog-tera-credit">{credit}</p>
              </div>
              <figure>
                <Image
                  src={article.assets[cover.path] || ""}
                  alt={cover.alt}
                  width={portrait.width}
                  height={portrait.height}
                />
                <figcaption>{locale === "en" ? "Interview guest Tera" : "受訪者 Tera"}</figcaption>
              </figure>
            </header>
            <div className="blog-tera-reading">
              <nav aria-label={t.toc}>
                <p>{t.toc}</p>
                <ul>
                  {outline.map((heading) => (
                    <li key={heading.id}>
                      <a href={`#${heading.id}`}>{heading.text}</a>
                    </li>
                  ))}
                </ul>
              </nav>
              <div>
                <BlogMarkdown article={interview} />
                {afterwordStart >= 0 && (
                  <div className="blog-tera-afterword">
                    <BlogMarkdown article={{ ...article, body: body.slice(afterwordStart) }} />
                  </div>
                )}
                <ShareArticle locale={locale} />
              </div>
            </div>
          </article>
        </main>
      </BlogShell>
    );
  }
  const outline = articleOutline(article.body);
  const author = data.authors.find((author) => author.id === m.author_id);
  const related = data.articles
    .filter(
      (a) => a.metadata.lang === locale && a.metadata.id !== m.id && a.metadata.topic === m.topic
    )
    .slice(0, 3);
  return (
    <BlogShell
      locale={locale}
      preview={data.preview}
      alternate={alternate ? blogPath(alternate.metadata.lang, alternate.metadata.slug) : undefined}
    >
      <BlogTelemetry
        locale={locale}
        article={{ id: article.metadata.id, slug: article.metadata.slug }}
      />
      <main className="blog-reader" id="blog-main" tabIndex={-1}>
        <a className="blog-back" href={blogPath(locale)}>
          ← {t.back}
        </a>
        <article>
          <header>
            <h1>{m.title}</h1>
            <p className="blog-dek">{m.description}</p>
            {m.tags.length > 0 && (
              <ul
                className="blog-post-tags blog-article-tags"
                aria-label={locale === "en" ? "Article tags" : "文章標籤"}
              >
                {m.tags.map((tag) => (
                  <li key={tag} className="blog-article-tag">
                    {tag}
                  </li>
                ))}
              </ul>
            )}
            <div className="blog-author">
              <p>{author?.name[locale]}</p>
              <div className="blog-meta">
                <time dateTime={m.published_at}>{dateLabel(m.published_at, locale)}</time>
                <span>
                  {readingMinutes(article.body)} {t.minutes}
                </span>
                {m.updated_at && (
                  <span>
                    {t.updated}{" "}
                    <time dateTime={m.updated_at}>{dateLabel(m.updated_at, locale)}</time>
                  </span>
                )}
              </div>
            </div>
          </header>
          {m.cover && (
            <Image
              className="blog-cover"
              src={article.assets[m.cover.path] || ""}
              alt={m.cover.alt}
              width={article.images.find((i) => i.path === m.cover?.path)?.width || 1200}
              height={article.images.find((i) => i.path === m.cover?.path)?.height || 800}
            />
          )}{" "}
          {outline.length >= 3 && (
            <details className="blog-toc">
              <summary>{t.toc}</summary>
              <ol>
                {outline.map((item) => (
                  <li key={item.id} className={item.depth === 3 ? "blog-subheading" : ""}>
                    <a href={`#${item.id}`}>{item.text}</a>
                  </li>
                ))}
              </ol>
            </details>
          )}
          <BlogMarkdown article={article} />
          <ShareArticle locale={locale} />
          <aside className="blog-cta">
            <h2>{t.ctaTitle}</h2>
            <p>{t.ctaBody}</p>
            <a className="blog-join" href="https://tally.so/r/44WXdk" data-blog-cta="beta-interest">
              {t.apply}
            </a>
          </aside>
        </article>
        {related.length > 0 && (
          <aside className="blog-related">
            <h2>{t.related}</h2>
            {related.map((a) => (
              <a key={a.metadata.id} href={blogPath(locale, a.metadata.slug)}>
                {a.metadata.title}
              </a>
            ))}
          </aside>
        )}
      </main>
    </BlogShell>
  );
}
