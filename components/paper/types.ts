export type Lang = "ko" | "en";
export type Text = Record<Lang, string>;

/** A picture put in from the Studio. */
export type Photo = { src: string; width: number; height: number; caption?: Text; credit?: string; tone?: "press" | "plain" };

export type Film = { id: string; title: Text; channel: string };

/** What stands in for a picture: the story's own figures, titles or lines, set large. */
export type Art =
  | { type: "figure"; value: string; label: Text }
  | { type: "books"; items: { title: string; by: string; note: Text }[] }
  | { type: "lines"; items: { year: string; text: string; by: string }[] };

export type Story = {
  kicker: Text;
  title: Text;
  deck?: Text;
  body: Record<Lang, string[]>;
  /** The rest of a long story: opened from the page and read in the clipping. */
  more?: { head: Text; body: Record<Lang, string[]>; source?: Story["source"] }[];
  source: { name: string; url: string; date: string };
  art?: Art;
  /** The large type was put in from the Studio, so it is shown even where the page did not plan for any. */
  ownArt?: boolean;
  video?: Film;
  photo?: Photo;
};

/** How a story is set on its page. */
export type Setting = { id: string; size: "xl" | "l" | "m" | "s"; columns?: 1 | 2 | 3; art?: "above" | "beside"; film?: "above" | "beside" };
export type Placed = Setting | { row: 2 | "wide"; items: Setting[] };
export type NewsPage = "theology" | "journals" | "culture";
/** The regions of the news, always in this order. Korea had a page of its own until 31 December 2026; it is part of Asia now. */
export type Region = "northAmerica" | "latinAmerica" | "asia" | "europe" | "world" | "korea";
export type NewsSection = { region: Region; stories: Placed[] };

/** One day's paper: its stories, and where each one stands. The daily job writes this file. */
export type Edition = {
  date: string;
  number: number;
  pages: Record<NewsPage, Placed[]> & {
    front: { lead: Setting; teasers: string[] };
    /** Pages 2 to 5. The regions follow one another; a page may hold several, and a region may run on to the next page. */
    news?: NewsSection[][];
  } & Partial<Record<Region, Placed[]>>;
  stories: Record<string, Story>;
};

/** A passage from Calvin or Bavinck, with its place in their thought. */
export type Voice = { who: Text; title: Text; quote: Text; text: Text; ref: Text; url: string; photo?: Photo };

/** A group working in film, art or music, introduced without charge. */
export type Group = {
  key: string; name: Text; place: Text; about: Text; give: Text; address: Text;
  email?: string; phone?: string; url?: string; giveUrl?: string; photo?: Photo;
};

export type Ad = {
  key: string; size: "full" | "half"; title: Text; text: Text; button: Text; url?: string;
  /** The advertiser's own artwork. */
  image?: string;
  /** A notice by the paper itself. */
  house?: boolean;
};

/** One week of the Westminster Standards. */
/** A word of the text, with where it comes from. */
export type Term = { word: Text; text: Text };
export type StudyWeek = {
  question: Text; answer: Text; proofs: Text; note: Text;
  /** Our commentary on the question, and on the section of the Confession. */
  guide: Text; terms: Term[];
  confession: { chapter: number; section: number; title: Text; text: Text; guide: Text; terms: Term[]; photo?: Photo };
  photo?: Photo;
};

type Place = Text & { href: string };
/** Inherited from Indo-European, made inside Greek, probably older than Greek, borrowed, or not settled. */
export type OriginKind = "root" | "greek" | "pre" | "loan" | "unknown";
export type StudyWord = {
  level: "basic" | "intermediate" | "advanced";
  word: string; translit: string; read: string; en: string; ko: string; times: number;
  /** A verse where it stands, and how it is tied to the word of the same level in the other language. */
  verse: Place; bond: Text; mate?: string;
  /** How the word is made, where it comes from and how its people used it. */
  note: Text;
  /** Greek words only: where the word comes from, and its relatives in other languages. */
  origin?: { kind: OriginKind; kin?: Text; text: Text };
};
export type Lesson = { words: StudyWord[]; grammar: { title: Text; body: Text; text: string; meaning: Text; ref: Place }; photo?: Photo };
export type StudyDay = { hebrew: Lesson; greek: Lesson };

/** One line in the list of earlier papers. */
export type Filed = { date: string; lead: string; title: Text };

export type Paper = {
  /** Every paper so far, newest first. */
  archive: Filed[];
  /** An earlier paper, which keeps the date it was printed. */
  archived: boolean;
  edition: Edition;
  voices: Voice[];
  groups: Group[];
  ads: Ad[];
  weeks: StudyWeek[];
  days: StudyDay[];
  /** On the last page, under the Bible. */
  backPhoto?: Photo;
};

export type ColumnText = { title?: string; deck?: string; body?: unknown[] };
/** A column by the owner of the paper, written in the Studio in one language or both. */
export type Column = {
  id: string;
  date: string;
  en?: ColumnText;
  ko?: ColumnText;
  onFront?: boolean;
  titleSize?: "huge" | "large" | "quiet";
  setting?: "one" | "two";
  dropCap?: boolean;
};
export type ColumnWording = { name: string; byline: string; about: string; earlier: string; empty: string };
export type ColumnDesk = Record<Lang, ColumnWording> & { portrait?: string };

export type { DailyVerseWording as VerseWording } from "../../sanity/lib/siteText";
