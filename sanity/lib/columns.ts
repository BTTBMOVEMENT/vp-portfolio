import type { Column, ColumnDesk, ColumnWording } from "../../components/paper/types";
import defaults from "../columnDefaults.json";
import sample from "../columnSample.json";
import { sanityFetch } from "./client";
import { sizedImage } from "./site";

const FIELDS = `
  "id": _id, "date": publishAt, onFront, titleSize, setting, dropCap,
  en{title, deck, body[]{..., "url": coalesce(url, asset->url), "size": asset->metadata.dimensions}},
  ko{title, deck, body[]{..., "url": coalesce(url, asset->url), "size": asset->metadata.dimensions}}`;

/** The columns that have reached their date, newest first; one asked for by id comes first. */
const COLUMNS_QUERY = `{
  "asked": *[_type == "column" && _id == $id][0]{${FIELDS}},
  "columns": *[_type == "column" && defined(publishAt) && dateTime(publishAt) <= dateTime(now())] | order(publishAt desc)[0...30]{${FIELDS}},
  "desk": *[_type == "columnDesk"][0]{en, ko, "portrait": portrait.asset->url}
}`;

type Reply = {
  asked: Column | null;
  columns: Column[];
  desk: { en?: Partial<ColumnWording>; ko?: Partial<ColumnWording>; portrait?: string } | null;
};

const filled = (base: ColumnWording, own?: Partial<ColumnWording>) =>
  ({ ...base, ...Object.fromEntries(Object.entries(own ?? {}).filter(([, v]) => v)) }) as ColumnWording;

export async function getColumns(id = ""): Promise<{ desk: ColumnDesk; columns: Column[] }> {
  let reply: Reply | null = null;
  try {
    reply = await sanityFetch<Reply>({ query: COLUMNS_QUERY, params: { id }, revalidate: 30 });
  } catch (error) {
    console.error("[paper] could not read the columns", error);
  }
  const columns = reply?.columns ?? [];
  const list = reply?.asked ? [reply.asked, ...columns.filter((c) => c.id !== reply.asked?.id)] : columns;
  return {
    desk: {
      en: filled(defaults.en, reply?.desk?.en),
      ko: filled(defaults.ko, reply?.desk?.ko),
      portrait: sizedImage(reply?.desk?.portrait, 300),
    },
    columns: list.length ? list : [sample as unknown as Column],
  };
}
