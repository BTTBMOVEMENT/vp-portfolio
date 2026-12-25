import type { Ad, Edition, Group, Paper, StudyDay, StudyWeek, Voice } from "../../components/paper/types";
import filed from "../../data/paper/archive/index.json";
import { PAPER_DEFAULTS, storyId } from "../paperDefaults";
import { PAPER_TEXT_DEFAULTS, type PaperText } from "../paperText";
import { sanityFetch } from "./client";
import { sizedImage } from "./site";

type Doc = { _id: string; _type: string; hidden?: boolean; imageUrl?: string } & Record<string, unknown>;

const PAPER_QUERY = `{
  "docs": *[
    (_type == "paperStory" && edition == $edition) ||
    _type in ["paperVoice", "paperGroup", "studyWeek", "studyDay"] ||
    (_type == "paperAd" && (!defined(from) || from <= $today) && (!defined(until) || until >= $today))
  ] | order(_createdAt asc){..., "imageUrl": image.asset->url},
  "offAds": *[_type == "paperAd" && ((defined(from) && from > $today) || (defined(until) && until < $today))]._id,
  "leads": *[_type == "paperStory" && _id in $leads]{_id, title},
  "text": *[_type == "paperText"][0]
}`;

const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);

/** What was written in the Studio, over the starting text; a place left empty keeps the starting text. */
function over<T>(base: T, own: unknown): T {
  if (own == null || own === "" || (Array.isArray(own) && !own.length)) return base;
  if (Array.isArray(base) && Array.isArray(own)) return own.map((v, i) => (isObject(v) ? over(base[i] ?? {}, v) : v)) as T;
  if (isObject(own)) {
    const out: Record<string, unknown> = isObject(base) ? { ...base } : {};
    for (const [k, v] of Object.entries(own)) if (!k.startsWith("_")) out[k] = over(out[k], v);
    return out as T;
  }
  return own as T;
}

const filmId = (id = "") => id.match(/(?:youtu\.be\/|v=|\/(?:embed|shorts|live)\/)([\w-]{11})/)?.[1] ?? id;

const BLANK = { en: "", ko: "" };
/** A week or a day added in the Studio starts from these, so that one half written still opens. */
const BLANK_WEEK: StudyWeek = {
  question: BLANK, answer: BLANK, proofs: BLANK, note: BLANK, guide: BLANK, terms: [],
  confession: { chapter: 1, section: 1, title: BLANK, text: BLANK, guide: BLANK, terms: [] },
};
const BLANK_LESSON = { words: [], grammar: { title: BLANK, body: BLANK, text: "", meaning: BLANK, ref: { ...BLANK, href: "/bible" } } };

/** The paper of an earlier day, or null when there is none of that date. */
async function fromArchive(date?: string): Promise<Edition | null> {
  if (!date || !filed.some((f) => f.date === date)) return null;
  return (await import(`../../data/paper/archive/${date}.json`)).default as Edition;
}

/** The newest paper, or the one of `date`. */
export async function getPaper(date?: string): Promise<Paper & { text: PaperText }> {
  const earlier = await fromArchive(date);
  const edition = earlier ?? PAPER_DEFAULTS.edition;
  const { voices, groups, ads, weeks, days } = PAPER_DEFAULTS;
  let docs: Doc[] = [];
  let offAds: string[] = [];
  let text: unknown = null;
  let leads: { _id: string; title?: unknown }[] = [];
  try {
    const reply = await sanityFetch<{ docs: Doc[]; offAds: string[]; leads: typeof leads; text: unknown }>({
      query: PAPER_QUERY,
      params: {
        edition: edition.date,
        today: earlier ? earlier.date : new Date().toISOString().slice(0, 10),
        leads: filed.map((f) => storyId(f.date, f.lead)),
      },
      revalidate: 60,
    });
    docs = reply.docs ?? [];
    offAds = reply.offAds ?? [];
    leads = reply.leads ?? [];
    text = reply.text;
  } catch (error) {
    console.error("[paper] could not read the Studio's text", error);
  }
  const byId = new Map(docs.map((d) => [d._id.replace(/^drafts\./, ""), d]));

  /** Pieces with a number: the Studio may change any of them, and add the ones that follow. */
  const numbered = <T,>(type: string, base: T[], blank: T): T[] => {
    const list = base.map((item, i) => over(item, byId.get(`${type}-${i + 1}`)));
    for (let n = base.length + 1; byId.has(`${type}-${n}`); n++) list.push(over(blank, byId.get(`${type}-${n}`)));
    return list;
  };
  /** Pieces with a name, and after them the ones made in the Studio. */
  const named = <T extends { key: string }>(type: string, base: T[], blank: Omit<T, "key">): T[] => {
    const own = docs.filter((d) => d._type === type && !base.some((b) => d._id.endsWith(`${type}-${b.key}`)));
    return [
      ...own.map((d) => ({ doc: d, item: over({ ...blank, key: d._id } as T, d) })),
      ...base.map((b) => ({ doc: byId.get(`${type}-${b.key}`), item: over(b, byId.get(`${type}-${b.key}`)) })),
    ].filter(({ doc }) => !doc?.hidden).map(({ item }) => item);
  };

  const stories = Object.fromEntries(Object.entries(edition.stories).map(([id, story]) => {
    const now = over(story, byId.get(storyId(edition.date, id)));
    return [id, now.video ? { ...now, video: { ...now.video, id: filmId(now.video.id) } } : now];
  }));

  return {
    archived: Boolean(earlier),
    archive: filed.map((f) => ({ ...f, title: over(f.title, leads.find((l) => l._id === storyId(f.date, f.lead))?.title) })),
    edition: { ...edition, stories } as Edition,
    voices: numbered<Voice>("paperVoice", voices, { who: BLANK, title: BLANK, quote: BLANK, text: BLANK, ref: BLANK, url: "" }),
    groups: named<Group>("paperGroup", groups, { name: BLANK, place: BLANK, about: BLANK, give: BLANK, address: BLANK }),
    ads: named<Ad>("paperAd", ads, { size: "half", title: BLANK, text: BLANK, button: BLANK })
      .filter((ad) => !offAds.some((id) => id.endsWith(`paperAd-${ad.key}`)))
      .map((ad) => ({ ...ad, image: sizedImage(docs.find((d) => d._id.endsWith(ad.key))?.imageUrl, 1400) })),
    weeks: numbered<StudyWeek>("studyWeek", weeks, BLANK_WEEK),
    days: numbered<StudyDay>("studyDay", days, { hebrew: BLANK_LESSON, greek: BLANK_LESSON }),
    text: over(PAPER_TEXT_DEFAULTS, text),
  };
}
