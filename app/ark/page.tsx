import type { Metadata } from "next";
import SectionRenderer from "../../components/sections/SectionRenderer";
import { getHomePage, getSettings } from "../../sanity/lib/site";

// Content is edited in Sanity and should appear right after publishing.
export const dynamic = "force-dynamic";

/** The home page before the newspaper: the ark, and the sections of "Home" in the Studio. */
export async function generateMetadata(): Promise<Metadata> {
  const [home, settings] = await Promise.all([getHomePage(), getSettings()]);
  return { title: home.title && home.title !== "Home" ? home.title : "The Ark", description: home.seoDescription || settings.seoDescription, alternates: { canonical: "/ark" } };
}

export default async function Page() {
  const [home, settings] = await Promise.all([getHomePage(), getSettings()]);
  return (
    <main>
      <SectionRenderer sections={home.sections || []} settings={settings} />
    </main>
  );
}
