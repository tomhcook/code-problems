import fs from "fs";
import path from "path";
import { renderMarkdown } from "./markdown";

const PROJECTS_DIR = path.resolve(process.cwd(), "../Projects");

export interface Project {
  slug: string;
  title: string;
  tagline: string;
  status: string;
  date: string;
  featured: boolean;
  order: number;
  url?: string;
  repoUrl?: string;
  image?: string;
  stack: string[];
  highlights: string[];
  caseStudy?: string;
  blog?: string;
  bodyHtml: string;
}

export function getAllProjects(): Project[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  const projects: Project[] = [];
  for (const entry of fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(PROJECTS_DIR, entry.name);
    const metaPath = path.join(dir, "project.json");
    if (!fs.existsSync(metaPath)) continue;
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
    const readmeFile = fs.readdirSync(dir).find((f) => f.toLowerCase() === "readme.md");
    projects.push({
      slug: entry.name.toLowerCase(),
      title: meta.title ?? entry.name,
      tagline: meta.tagline ?? "",
      status: meta.status ?? "",
      date: meta.date ?? "",
      featured: Boolean(meta.featured),
      order: typeof meta.order === "number" ? meta.order : 999,
      url: meta.url,
      repoUrl: meta.repoUrl,
      image: meta.image,
      stack: Array.isArray(meta.stack) ? meta.stack : [],
      highlights: Array.isArray(meta.highlights) ? meta.highlights : [],
      caseStudy: meta.caseStudy,
      blog: meta.blog,
      bodyHtml: readmeFile ? renderMarkdown(fs.readFileSync(path.join(dir, readmeFile), "utf-8")) : "",
    });
  }
  return projects.sort((a, b) => a.order - b.order || b.date.localeCompare(a.date));
}

export function getProject(slug: string): Project | undefined {
  return getAllProjects().find((p) => p.slug === slug.toLowerCase());
}
