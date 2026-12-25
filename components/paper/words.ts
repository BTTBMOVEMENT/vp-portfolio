import type { Lang } from "./types";

/** Fixed wording of the paper. In production this belongs in Sanity, like the rest of the site's text. */
export const WORDS = {
  ko: {
    tagline: "전 세계 개혁교회의 소식을 한곳에",
    motto: "오직 성경 · 오직 그리스도 · 오직 은혜 · 오직 믿음 · 오직 하나님께 영광",
    trial: "시험판",
    gathered: "이 판의 기사를 모은 날",
    source: "원문",
    read: "원문 읽기",
    more: "크게 보기",
    turnTo: "면에 계속",
    film: "영상 보기",
    filmNote: "영상은 유튜브 공식 재생기로 재생합니다.",
    column: "칼럼",
    readColumn: "칼럼 전체 읽기",
    continued: "6면에서 이어짐",
    onPage: "6면에 전문",
    editor: "관리자",
    close: "닫기",
    prev: "앞면으로",
    next: "다음 면으로",
    pages: ["종합", "한국", "북미", "유럽", "세계 교회", "칼럼", "논단", "찬송과 말씀"],
    page: (n: number) => `${n}면`,
    inside: "오늘의 지면",
    verse: "오늘의 말씀",
    bible: "히브리어·헬라어 성경 펴기",
    bibleShort: ["원어 ", "성경"],
    pictures: "활동사진관",
    colophon: "펴내는 원칙",
    colophonText:
      "기사는 원문을 읽고 우리 말로 짧게 요약하며, 모든 기사에 원문 주소를 답니다. 원문 전체와 사진은 옮겨 싣지 않습니다. AI로 만든 그림과 영상은 쓰지 않으며, 뉴스 영상은 올린 곳의 공식 재생기로 보여 줍니다.",
    hint: "종이 아무 데나 잡고 넘겨 보세요",
    swipe: "옆으로 밀어 넘겨 보세요",
  },
  en: {
    tagline: "News of the Reformed churches, from around the world",
    motto: "Scripture alone · Christ alone · Grace alone · Faith alone · Glory to God alone",
    trial: "Trial edition",
    gathered: "Stories gathered on",
    source: "Source",
    read: "Read the original",
    more: "Enlarge",
    turnTo: "",
    film: "Watch the film",
    filmNote: "Films play in YouTube’s own player.",
    column: "Column",
    readColumn: "Read the whole column",
    continued: "Continued from page 6",
    onPage: "Page 6",
    editor: "Editor’s desk",
    close: "Close",
    prev: "Turn back",
    next: "Turn the page",
    pages: ["Front page", "Korea", "North America", "Europe", "World", "Column", "Opinion", "Hymn & Word"],
    page: (n: number) => `Page ${n}`,
    inside: "Inside today",
    verse: "Word for today",
    bible: "Open the Hebrew & Greek Bible",
    bibleShort: ["Hebrew & Greek", "Bible"],
    pictures: "The Picture House",
    colophon: "How this paper is made",
    colophonText:
      "We read each original, summarise it briefly in our own words and link to it. We do not reprint full articles or photographs. No pictures or films here are made with AI, and news films play in the publisher’s official player.",
    hint: "Take the paper anywhere and turn it",
    swipe: "Swipe to turn the page",
  },
} satisfies Record<Lang, unknown>;

export type Words = (typeof WORDS)[Lang];

const LOCALE: Record<Lang, string> = { ko: "ko-KR", en: "en-GB" };

/** "2026-12-24" → "2026년 12월 24일 목요일" */
export function longDate(iso: string, lang: Lang) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(LOCALE[lang], {
    timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "long",
  });
}

export function shortDate(iso: string, lang: Lang) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(LOCALE[lang], { timeZone: "UTC", month: "long", day: "numeric" });
}
