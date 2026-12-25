import type { Metadata } from "next";
import BibleLibrary from "../../components/bible/BibleLibrary";
import { getPlainSiteText, getSiteText } from "../../sanity/lib/siteText";

export async function generateMetadata(): Promise<Metadata> {
  const text = await getPlainSiteText();
  return { title: text.metaBibleTitle, description: text.metaBibleDescription, alternates: { canonical: "/bible" } };
}

export default async function BiblePage() {
  const text = await getSiteText();
  return <BibleLibrary text={text} />;
}
