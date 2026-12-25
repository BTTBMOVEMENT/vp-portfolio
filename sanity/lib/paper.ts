import type { Ad, Art, Edition, Group, Paper, Photo, Story, StudyDay, StudyWeek, Voice } from "../../components/paper/types";
import filed from "../../data/paper/archive/index.json";
import { PAPER_DEFAULTS, storyId } from "../paperDefaults";
import { PAPER_TEXT_DEFAULTS, type PaperText } from "../paperText";
import { sanityFetch } from "./client";
import { sizedImage } from "./site";

type Asset = { url?: string; width?: number; height?: number } | null;
/** A picture field of the Studio. */
type Picture = { crop?: { top: number; bottom: number; left: number; right: number }; caption?: Partial<Photo["caption"]>; credit?: string; tone?: Photo["tone"] };
type OwnArt = { type?: Art["type"]; value?: string; label?: unknown; books?: unknown[]; lines?: unknown[] };
type Doc = { _id: string; _type: string; hidden?: boolean; hideArt?: boolean; imageUrl?: string; pictures?: Record<string, Asset> } & Record<string, unknown>;

const asset = (path: string) => `${path}.asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height}`;

const PAPER_QUERY = `{
  "docs": *[
    (_type == "paperStory" && edition == $edition) ||
    _type in ["paperVoice", "paperGroup", "studyWeek", "studyDay"] ||
    (_type == "paperAd" && (!defined(from) || from <= $today) && (!defined(until) || until >= $today))
  ] | order(_createdAt asc){..., "imageUrl": image.asset->url,
    "pictures": {"main": ${asset("photo")}, "confession": ${asset("confession.photo")}, "hebrew": ${asset("hebrew.photo")}, "greek": ${asset("greek.photo")}}},
  "offAds": *[_type == "paperAd" && ((defined(from) && from > $today) || (defined(until) && until < $today))]._id,
  "leads": *[_type == "paperStory" && _id in $leads]{_id, title},
  "text": *[_type == "paperText"][0]{..., "backAsset": ${asset("backPhoto")}}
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

/** The picture of a piece, cut as the editor cut it. */
function photoOf(field: unknown, file?: Asset): Photo | undefined {
  if (!isObject(field) || !file?.url || !file.width || !file.height) return undefined;
  const { crop, caption, credit, tone } = field as Picture;
  const left = Math.round((crop?.left ?? 0) * file.width);
  const top = Math.round((crop?.top ?? 0) * file.height);
  const width = Math.max(1, Math.round(file.width * (1 - (crop?.right ?? 0))) - left);
  const height = Math.max(1, Math.round(file.height * (1 - (crop?.bottom ?? 0))) - top);
  return { src: sizedImage(`${file.url}?rect=${left},${top},${width},${height}`, 1400)!, width, height, caption: { ...BLANK, ...caption }, credit, tone };
}

/** A story's large type: what the Studio holds, over the day's own when both are of one kind. */
function artOf(base: Art | undefined, own: OwnArt): Art | undefined {
  const type = own.type ?? base?.type;
  const same = base?.type === type ? base : undefined;
  if (type === "figure") {
    const from = same?.type === "figure" ? same : { type, value: "", label: BLANK };
    const art = over(from, { value: own.value, label: own.label });
    return art.value ? art : undefined;
  }
  if (type !== "books" && type !== "lines") return undefined;
  const items = own[type]?.length
    ? own[type].map((item) => over<unknown>(type === "books" ? { title: "", by: "", note: BLANK } : { year: "", text: "", by: "" }, item))
    : same && "items" in same ? same.items : [];
  return items.length ? ({ type, items } as Art) : undefined;
}

const filmId = (id = "") => id.match(/(?:youtu\.be\/|v=|\/(?:embed|shorts|live)\/)([\w-]{11})/)?.[1] ?? id;

const BLANK = { en: "", ko: "" };
/** A week or a day added in the Studio starts from these, so that one half written still opens. */
const BLANK_WEEK: StudyWeek = {
  question: BLANK, answer: BLANK, proofs: BLANK, note: BLANK, guide: BLANK, terms: [],
  confession: { chapter: 1, section: 1, title: BLANK, text: BLANK, guide: BLANK, terms: [] },
};
const BLANK_LESSON = { words: [], grammar: { title: BLANK, body: BLANK, text: "", meaning: BLANK, ref: { ...BLANK, href: "/bible" } } };

/** The day where the paper is made (US Central), as YYYY-MM-DD: notices begin and end by it. */
const dayAtTheDesk = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());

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
        today: earlier ? earlier.date : dayAtTheDesk(),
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

  /** The pictures come last: the raw picture fields are replaced by what the page can show. */
  const pictured = <T extends { photo?: Photo }>(item: T, doc: Doc | undefined, field: unknown = doc?.photo, name = "main"): T =>
    ({ ...item, photo: photoOf(field, doc?.pictures?.[name]) });
  const part = (doc: Doc | undefined, name: string) => (doc?.[name] as { photo?: unknown } | undefined)?.photo;

  const stories = Object.fromEntries(Object.entries(edition.stories).map(([id, story]) => {
    const doc = byId.get(storyId(edition.date, id));
    if (!doc) return [id, story];
    const { art, photo, pictures, hideArt, ...words } = doc;
    const now: Story = { ...over<Story>({ ...story, art: undefined }, words), photo: photoOf(photo, pictures?.main) };
    const ownArt = isObject(art) && Boolean((art as OwnArt).type);
    now.art = hideArt ? undefined : ownArt ? artOf(story.art, art as OwnArt) : story.art;
    now.ownArt = ownArt;
    if (now.video) now.video = { ...now.video, title: { ...BLANK, ...now.video.title }, channel: now.video.channel ?? "", id: filmId(now.video.id) };
    if (!now.video?.id) delete now.video;
    return [id, now];
  }));

  return {
    archived: Boolean(earlier),
    archive: filed.map((f) => ({ ...f, title: over(f.title, leads.find((l) => l._id === storyId(f.date, f.lead))?.title) })),
    edition: { ...edition, stories } as Edition,
    voices: numbered<Voice>("paperVoice", voices, { who: BLANK, title: BLANK, quote: BLANK, text: BLANK, ref: BLANK, url: "" })
      .map((voice, i) => pictured(voice, byId.get(`paperVoice-${i + 1}`))),
    groups: named<Group>("paperGroup", groups, { name: BLANK, place: BLANK, about: BLANK, give: BLANK, address: BLANK })
      .map((group) => pictured(group, byId.get(group.key.replace(/^drafts\./, "")) ?? byId.get(`paperGroup-${group.key}`))),
    ads: named<Ad>("paperAd", ads, { size: "half", title: BLANK, text: BLANK, button: BLANK })
      .filter((ad) => !offAds.some((id) => id.endsWith(`paperAd-${ad.key}`)))
      .map((ad) => ({ ...ad, image: sizedImage(docs.find((d) => d._id.endsWith(ad.key))?.imageUrl, 1400) })),
    weeks: numbered<StudyWeek>("studyWeek", weeks, BLANK_WEEK).map((week, i) => {
      const doc = byId.get(`studyWeek-${i + 1}`);
      return { ...pictured(week, doc), confession: pictured(week.confession, doc, part(doc, "confession"), "confession") };
    }),
    days: numbered<StudyDay>("studyDay", days, { hebrew: BLANK_LESSON, greek: BLANK_LESSON }).map((day, i) => {
      const doc = byId.get(`studyDay-${i + 1}`);
      return { hebrew: pictured(day.hebrew, doc, part(doc, "hebrew"), "hebrew"), greek: pictured(day.greek, doc, part(doc, "greek"), "greek") };
    }),
    backPhoto: photoOf((text as { backPhoto?: unknown } | null)?.backPhoto, (text as { backAsset?: Asset } | null)?.backAsset),
    text: Object.fromEntries(Object.entries(PAPER_TEXT_DEFAULTS).map(([key, value]) => [key, over(value, (text as Record<string, unknown> | null)?.[key])])) as PaperText,
  };
}
