import { describe, expect, it } from "vitest";
import { articlesInSeries, articleSeries, editorialFeed, filterEditorialArticles } from "../editorial";

const make = (id: string, publishedAt: string, tags: string[] = []) => ({
  id,
  publishedAt,
  tags,
  title: id,
  description: "Article description",
  body: "Article body",
});

describe("blog editorial navigation", () => {
  const insights = make("insights", "2026-12-22", ["AI 協作"]);
  const second = make("second", "2026-12-15", ["教練實務"]);
  const older = make("older", "2026-12-09", ["Build in Public"]);

  it("preserves existing tags and derives the series from bilingual-stable labels", () => {
    expect(articleSeries(["Build in Public"])).toBe("build");
    expect(articleSeries(["People in Practice", "教練實務"])).toBe("interviews");
    expect(articleSeries(["AI 協作"])).toBe("insights");
    expect(second.tags).toEqual(["教練實務"]);
  });

  it("sorts a newly published interview first and avoids duplicate featuring", () => {
    const latest = make("latest-interview", "2027-01-05", ["People in Practice"]);
    const posts = articlesInSeries([older, latest, second, insights], "all");
    const feed = editorialFeed(posts, true);
    expect(feed.map(({ article, kind }) => [article.id, kind])).toEqual([
      ["latest-interview", "article"],
      ["insights", "article"],
      ["second", "article"],
      ["older", "article"],
    ]);
  });

  it("features an eligible older interview once after the two newest articles", () => {
    const interview = make("interview", "2026-12-12", ["People in Practice"]);
    const posts = articlesInSeries([older, interview, second, insights], "all");
    const feed = editorialFeed(posts, true);
    expect(feed.map(({ article, kind }) => [article.id, kind])).toEqual([
      ["insights", "article"],
      ["second", "article"],
      ["interview", "feature"],
      ["older", "article"],
    ]);
  });

  it("keeps every article when no feature is enabled and filters across series", () => {
    const interview = make("interview", "2026-12-12", ["People in Practice", "教練實務"]);
    const posts = articlesInSeries([older, interview, second, insights], "all");
    expect(editorialFeed(posts, false).every(({ kind }) => kind === "article")).toBe(true);
    expect(filterEditorialArticles(posts, "教練實務", "", "zh-TW").map(({ id }) => id))
      .toEqual(["second", "interview"]);
    expect(articlesInSeries(posts, "interviews").map(({ id }) => id)).toEqual(["interview"]);
    expect(articlesInSeries(posts, "build").map(({ id }) => id)).toEqual(["older"]);
    expect(filterEditorialArticles(posts, null, "article BODY", "en")).toHaveLength(4);
  });

  it("does not show a feature without an eligible interview", () => {
    expect(editorialFeed([insights, second, older], true).some(({ kind }) => kind === "feature"))
      .toBe(false);
  });
});

