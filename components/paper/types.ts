export type Lang = "ko" | "en";
export type Text = Record<Lang, string>;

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
  source: { name: string; url: string; date: string };
  art?: Art;
  video?: Film;
};

/** One day's paper. The daily job writes one of these files. */
export type Edition = { date: string; number: number; stories: Record<string, Story> };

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
  /** Shown until the first real column is published. */
  sample?: boolean;
};
export type ColumnWording = { name: string; byline: string; about: string; earlier: string; empty: string };
export type ColumnDesk = Record<Lang, ColumnWording> & { portrait?: string };
