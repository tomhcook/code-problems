import { Metadata } from "next";
import Landing from "./Landing";
import { SITE_URL, OG_IMAGE } from "../lib/site";

const TITLE = "Thomas Cook | Software Engineer: Projects, Case Studies & CV";
const DESCRIPTION = "Thomas Cook is a software engineer in Lincoln, UK (C#/.NET, React, TypeScript, Azure, AWS). Projects, engineering case studies, writing and CV.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  authors: [{ name: "Thomas Cook", url: `${SITE_URL}/` }],
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}/`,
    siteName: "Thomas Cook — Software Engineer",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Thomas Cook, Software Engineer" }],
    locale: "en_GB",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG_IMAGE] },
};

export default function Home() {
  return <Landing />;
}
