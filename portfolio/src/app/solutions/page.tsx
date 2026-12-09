import { Metadata } from "next";
import { getAllSolutions } from "../../lib/solutions";
import { getCVSkills } from "../../lib/cv";
import Dashboard from "../Dashboard";
import { SITE_URL, OG_IMAGE } from "../../lib/site";

const TITLE = "Code Challenges | Thomas Cook, Software Engineer";
const DESCRIPTION = "Algorithm and interview practice solutions by Thomas Cook in C#, Python, C++ and TypeScript: LeetCode, Daily Coding Problems and GreatFrontEnd.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/solutions` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}/solutions`, images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Thomas Cook, Software Engineer" }] },
};

export default function SolutionsPage() {
  return <Dashboard solutions={getAllSolutions()} cvSkills={getCVSkills()} standalone />;
}
