export type Lang = "ko" | "en";
export type Text = Record<Lang, string>;

export type Photo = { clip: string; ratio: string; caption: Text };
export type Film = { id: string; title: Text; channel: string };

export type Story = {
  kicker: Text;
  title: Text;
  deck?: Text;
  body: Record<Lang, string[]>;
  source: { name: string; url: string; date: string };
  photo?: Photo;
  video?: Film;
};

/** One day's paper. The daily job writes one of these files. */
export type Edition = { date: string; number: number; stories: Record<string, Story> };
