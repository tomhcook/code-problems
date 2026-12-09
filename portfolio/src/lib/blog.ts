import fs from "fs";
import path from "path";
import { Marked } from "marked";
import hljs from "highlight.js";

const BLOG_DIR = path.resolve(process.cwd(), "../Blog");

export interface BlogPost {
  slug: string;
  title: string;
  summary: string;
  html: string;
  date: string;
}

const marked = new Marked({
  renderer: {
    code({ text, lang }) {
      const language = lang && hljs.getLanguage(lang) ? lang : undefined;
      const value = language
        ? hljs.highlight(text, { language }).value
        : hljs.highlightAuto(text).value;
      const label = (lang || "text").toLowerCase();
      return `<div class="code-block"><div class="code-block-header"><span class="code-block-lang">${label}</span><button type="button" class="code-copy-btn" data-copy-code>Copy</button></div><pre><code class="hljs language-${language ?? "text"}">${value}</code></pre></div>`;
    },
  },
});

export function getAllPosts(): BlogPost[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((file) => {
      const full = path.join(BLOG_DIR, file);
      const raw = fs.readFileSync(full, "utf-8");
      const lines = raw.split(/\r?\n/);
      const h1 = lines.find((l) => l.startsWith("# "));
      const title = h1 ? h1.replace(/^#\s*/, "").trim() : file.replace(/\.md$/, "");
      const body = raw.replace(/^# .*\r?\n/, "");
      const summary =
        (lines.find((l) => l.trim() && !l.startsWith("#") && !l.startsWith("*") && !l.startsWith("-")) || "")
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .trim();
      return {
        slug: file.replace(/\.md$/, "").toLowerCase(),
        title,
        summary,
        html: marked.parse(body) as string,
        date: fs.statSync(full).mtime.toISOString().slice(0, 10),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(slug: string): BlogPost | undefined {
  return getAllPosts().find((p) => p.slug === slug.toLowerCase());
}
