import type { Metadata } from "next";
import { IM_Fell_Double_Pica, Nanum_Myeongjo, Song_Myung } from "next/font/google";
import Newspaper from "../../components/paper/Newspaper";
import type { Edition } from "../../components/paper/types";
import edition from "../../data/paper/2026-12-24.json";
import "./paper.css";

export const metadata: Metadata = {
  title: "Newspaper (prototype)",
  robots: { index: false, follow: false },
};

const fell = IM_Fell_Double_Pica({ variable: "--font-fell", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
// Google serves Korean fonts in many small parts, so the browser fetches only the ones a page needs
const myeongjo = Nanum_Myeongjo({ variable: "--font-myeongjo", weight: ["400", "700", "800"], preload: false });
const songMyung = Song_Myung({ variable: "--font-song", weight: "400" });

export default function PaperPage() {
  return (
    <div className={`${fell.variable} ${myeongjo.variable} ${songMyung.variable}`}>
      <Newspaper edition={edition as Edition} />
    </div>
  );
}
