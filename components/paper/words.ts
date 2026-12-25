import type { PaperKey, PaperText } from "../../sanity/paperText";
import type { Lang } from "./types";

export type Words = Record<PaperKey, string>;

/** The paper's wording in one language. */
export const wordsIn = (text: PaperText, lang: Lang) =>
  Object.fromEntries(Object.entries(text).map(([key, value]) => [key, value[lang]])) as Words;

/** Fills the {name} places of a wording. */
export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));

const LOCALE: Record<Lang, string> = { ko: "ko-KR", en: "en-GB" };

/** "2026-12-24" → "2026년 12월 24일 목요일" */
export function longDate(iso: string, lang: Lang) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(LOCALE[lang], {
    timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "long",
  });
}

/** "2026-12-24" → "24 December"; a date known only by its month, "2026-09" → "September 2026" */
export function shortDate(iso: string, lang: Lang) {
  const whole = iso.length > 7;
  return new Date(`${iso}${whole ? "" : "-01"}T12:00:00Z`).toLocaleDateString(LOCALE[lang], {
    timeZone: "UTC", month: "long", ...(whole ? { day: "numeric" } : { year: "numeric" }),
  });
}
