import type { Column, ColumnDesk, ColumnWording } from "../../components/paper/types";
import defaults from "../columnDefaults.json";
import { sanityFetch } from "./client";
import { sizedImage } from "./site";

const FIELDS = `
  "id": _id, "date": publishAt, onFront, titleSize, setting, dropCap,
  en{title, deck, body[]{..., "url": coalesce(url, asset->url), "size": asset->metadata.dimensions}},
  ko{title, deck, body[]{..., "url": coalesce(url, asset->url), "size": asset->metadata.dimensions}}`;

/** The columns up to a day ahead (the reader's clock decides when their day has come), newest first, with the one asked for by id and those around an earlier day. */
const COLUMNS_QUERY = `{
  "asked": *[_type == "column" && _id == $id][0]{${FIELDS}},
  "columns": *[_type == "column" && defined(publishAt) && dateTime(publishAt) <= dateTime(now()) + 86400] | order(publishAt desc)[0...30]{${FIELDS}},
  "ofDay": *[_type == "column" && $day != "" && dateTime(publishAt) > dateTime($day + "T00:00:00Z") - 86400 && dateTime(publishAt) < dateTime($day + "T00:00:00Z") + 172800] | order(publishAt desc){${FIELDS}},
  "desk": *[_type == "columnDesk"][0]{en, ko, "portrait": portrait.asset->url}
}`;

type Reply = {
  asked: Column | null;
  columns: Column[];
  ofDay: Column[];
  desk: { en?: Partial<ColumnWording>; ko?: Partial<ColumnWording>; portrait?: string } | null;
};

const filled = (base: ColumnWording, own?: Partial<ColumnWording>) =>
  ({ ...base, ...Object.fromEntries(Object.entries(own ?? {}).filter(([, v]) => v)) }) as ColumnWording;

export async function getColumns(id = "", day = ""): Promise<{ desk: ColumnDesk; columns: Column[] }> {
  let reply: Reply | null = null;
  try {
    reply = await sanityFetch<Reply>({ query: COLUMNS_QUERY, params: { id, day }, revalidate: 30 });
  } catch (error) {
    console.error("[paper] could not read the columns", error);
  }
  const found = [...(reply?.columns ?? []), ...(reply?.ofDay ?? []), ...(reply?.asked ? [reply.asked] : [])];
  const columns = [...new Map(found.map((c) => [c.id, c])).values()].filter((c) => c.date).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  return {
    desk: {
      en: filled(defaults.en, reply?.desk?.en),
      ko: filled(defaults.ko, reply?.desk?.ko),
      portrait: sizedImage(reply?.desk?.portrait, 300),
    },
    columns,
  };
}
