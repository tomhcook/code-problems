import Link from "next/link";
import { Metadata } from "next";
import { getAllPosts } from "../../lib/blog";
import { SITE_URL } from "../../lib/site";

export const metadata: Metadata = {
  title: "Blog | Thomas Cook, Software Engineer",
  description: "Write-ups on projects and engineering problems by Thomas Cook.",
  alternates: { canonical: `${SITE_URL}/blog` },
};

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <div className="container" style={{ maxWidth: "860px" }}>
      <h1 style={{ fontSize: "24px", marginBottom: "16px" }}>Blog</h1>
      <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "16px" }}>
        {posts.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} style={{ fontWeight: 600, color: "var(--accent-secondary)" }}>{p.title}</Link>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", margin: "4px 0" }}>{p.summary}</p>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{p.date}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
