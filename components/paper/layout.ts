import type { Edition, NewsPage, NewsSection, Placed, Region, Setting } from "./types";

/** The first page of the news from the regions. */
const FIRST_NEWS_PAGE = 2;
/** Papers up to 31 December 2026 gave each of these pages to one region. */
const ONE_REGION: Record<number, Region> = { 2: "korea", 3: "northAmerica", 4: "europe", 5: "world" };
/** The other inside pages that the day's file fills. */
const PAGE_OF: Record<NewsPage, number> = { theology: 6, journals: 7, culture: 9 };

const settings = (rows: Placed[]): Setting[] => rows.flatMap((p) => ("row" in p ? p.items : [p]));

/** The regions on a news page, in the order they are read. */
export function regionsOn({ pages }: Edition, n: number): NewsSection[] {
  if (pages.news) return pages.news[n - FIRST_NEWS_PAGE] ?? [];
  const region = ONE_REGION[n];
  return region && pages[region] ? [{ region, stories: pages[region] }] : [];
}

/** Every story of the paper with its page and its setting there; the teasers of the front page are not counted. */
export function placedStories(edition: Edition): { page: number; setting: Setting }[] {
  const { pages } = edition;
  return [
    { page: 1, setting: pages.front.lead },
    ...[2, 3, 4, 5].flatMap((page) => regionsOn(edition, page).flatMap((s) => settings(s.stories).map((setting) => ({ page, setting })))),
    ...(Object.keys(PAGE_OF) as NewsPage[]).flatMap((name) => settings(pages[name]).map((setting) => ({ page: PAGE_OF[name], setting }))),
  ];
}
