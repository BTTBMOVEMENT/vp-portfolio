import type { Ad, Art, Edition, Group, StudyDay, StudyWeek, Voice } from "../components/paper/types";
import ads from "../data/paper/ads.json";
import groups from "../data/paper/groups.json";
import latest from "../data/paper/latest.json";
import days from "../data/paper/study/days.json";
import weeks from "../data/paper/study/weeks.json";
import voices from "../data/paper/voices.json";

/** What the paper prints until something else is published in the Studio. */
export const PAPER_DEFAULTS = {
  edition: latest as Edition,
  ads: ads as Ad[],
  groups: groups as Group[],
  voices: voices as Voice[],
  weeks: weeks as StudyWeek[],
  days: days as unknown as StudyDay[],
};

/** The document that stands for one printed piece, by a fixed id: "studyWeek-1", "paperGroup-labri". */
export type PaperPiece = { type: string; id: string; title: string; value: Record<string, unknown> };

const numbered = (type: string, list: object[], title: (item: never, n: number) => string): PaperPiece[] =>
  list.map((value, i) => ({ type, id: `${type}-${i + 1}`, title: title(value as never, i + 1), value: value as Record<string, unknown> }));
const keyed = (type: string, list: { key: string; [name: string]: unknown }[], title: (item: never) => string): PaperPiece[] =>
  list.map(({ key, ...value }) => ({ type, id: `${type}-${key}`, title: title(value as never), value }));

export const storyId = (date: string, id: string) => `paperStory-${date}-${id}`;

/** The large type of a story as its form in the Studio holds it: the two kinds of list have a field each. */
const artForm = (art?: Art) => {
  if (!art || art.type === "figure") return art;
  return { type: art.type, [art.type]: art.items };
};

/** The stories whose page has a place for their large type. */
const WITH_ART = new Set(
  Object.values(PAPER_DEFAULTS.edition.pages)
    .flatMap((page) => (Array.isArray(page) ? page.flatMap((p) => ("row" in p ? p.items : [p])) : [page.lead]))
    .filter((setting) => setting.art)
    .map((setting) => setting.id),
);

export const PAPER_PIECES: Record<string, PaperPiece[]> = {
  paperStory: Object.entries(PAPER_DEFAULTS.edition.stories).map(([id, story]) => ({
    type: "paperStory",
    id: storyId(PAPER_DEFAULTS.edition.date, id),
    title: story.title.ko,
    value: { edition: PAPER_DEFAULTS.edition.date, ...story, art: WITH_ART.has(id) ? artForm(story.art) : undefined },
  })),
  paperVoice: numbered("paperVoice", PAPER_DEFAULTS.voices, (v: Voice, n) => `${n}주 · ${v.title.ko}`),
  paperGroup: keyed("paperGroup", PAPER_DEFAULTS.groups, (g: Group) => g.name.ko),
  paperAd: keyed("paperAd", PAPER_DEFAULTS.ads, (a: Ad) => a.title.ko),
  studyWeek: numbered("studyWeek", PAPER_DEFAULTS.weeks, (w: StudyWeek, n) => `제${n}문 · ${w.question.ko}`),
  studyDay: numbered("studyDay", PAPER_DEFAULTS.days, (d: StudyDay, n) => `${n}일 · ${d.hebrew.grammar.title.ko} / ${d.greek.grammar.title.ko}`),
};
