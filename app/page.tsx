import type { Metadata } from "next";
import { Abril_Fatface, IM_Fell_Double_Pica, Nanum_Myeongjo, Song_Myung } from "next/font/google";
import OrganizationJsonLd from "../components/seo/OrganizationJsonLd";
import WebSiteJsonLd from "../components/seo/WebSiteJsonLd";
import Newspaper from "../components/paper/Newspaper";
import { getColumns } from "../sanity/lib/columns";
import { getPaper } from "../sanity/lib/paper";
import { getDailyVerseWording } from "../sanity/lib/siteText";
import { paperBuild } from "../lib/paperBuild";
import "../components/paper/paper.css";

export async function generateMetadata(): Promise<Metadata> {
  const { text } = await getPaper();
  const description = text.tagline.en;
  return { description, alternates: { canonical: "/" }, openGraph: { type: "website", url: "/", description }, twitter: { card: "summary", description } };
}

const fell = IM_Fell_Double_Pica({ variable: "--font-fell", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const fat = Abril_Fatface({ variable: "--font-fat", subsets: ["latin"], weight: "400" });
// Google serves Korean fonts in many small parts, so the browser fetches only the ones a page needs
const myeongjo = Nanum_Myeongjo({ variable: "--font-myeongjo", weight: ["400", "700", "800"], preload: false });
const songMyung = Song_Myung({ variable: "--font-song", weight: "400" });

const COLUMN_PAGE = 8;
const LAST_PAGE = 16;

/** `?date=2026-12-24` opens the paper of that day, `?page=6` opens the paper at that page, `?column=<id>` at that column. */
export default async function PaperPage({ searchParams }: { searchParams: Promise<{ page?: string | string[]; column?: string | string[]; date?: string | string[] }> }) {
  const { page, column, date } = await searchParams;
  const id = typeof column === "string" ? column : "";
  const day = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
  const [{ desk, columns }, { text, ...paper }, verses] = await Promise.all([getColumns(id, day), getPaper(day), getDailyVerseWording()]);
  const asked = id ? COLUMN_PAGE : Number(page) || 1;
  return (
    <div className={`${fell.variable} ${fat.variable} ${myeongjo.variable} ${songMyung.variable}`}>
      <OrganizationJsonLd />
      <WebSiteJsonLd />
      <Newspaper key={paper.archived ? paper.edition.date : ""} build={paperBuild()} paper={paper} text={text} columnDesk={desk} columns={columns} askedColumn={id || undefined} verses={verses} startPage={Math.min(LAST_PAGE, Math.max(1, Math.round(asked))) - 1} />
    </div>
  );
}
