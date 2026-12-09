import Link from "next/link";
import { Metadata } from "next";
import { getAllProjects } from "../../lib/projects";
import { SITE_URL, OG_IMAGE, assetPath } from "../../lib/site";

export const metadata: Metadata = {
  title: "Projects | Thomas Cook, Software Engineer",
  description: "Personal and side projects by Thomas Cook, with live links, tech stacks and write-ups.",
  alternates: { canonical: `${SITE_URL}/projects` },
  openGraph: {
    title: "Projects | Thomas Cook, Software Engineer",
    description: "Personal and side projects by Thomas Cook, with live links, tech stacks and write-ups.",
    url: `${SITE_URL}/projects`,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Thomas Cook, Software Engineer" }],
  },
};

export default function ProjectsIndex() {
  const projects = getAllProjects();
  return (
    <div className="container">
      <h1 style={{ fontSize: "24px", fontWeight: 600, marginBottom: "8px" }}>Projects</h1>
      <p style={{ color: "var(--text-secondary)", marginBottom: "24px", maxWidth: "720px" }}>
        Things I have built outside of client and employer work. Each one links to the live version and, where there is one, a write-up.
      </p>
      <section className="pinned-grid">
        {projects.map((p) => (
          <Link
            key={p.slug}
            href={`/projects/${p.slug}`}
            className="pinned-card project-card"
            style={{ textDecoration: "none" }}
            data-goatcounter-click={`project-${p.slug}`}
          >
            {p.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetPath(p.image)} alt={`${p.title} preview`} className="project-card-img" loading="lazy" />
            )}
            <div>
              <div className="pinned-card-title">
                <span style={{ color: "var(--accent-secondary)", fontWeight: 600 }}>{p.title}</span>{" "}
                {p.status && <span className="repo-badge">{p.status}</span>}
              </div>
              <p className="pinned-card-desc">{p.tagline}</p>
            </div>
            <div className="project-tags">
              {p.stack.slice(0, 5).map((t) => (
                <span key={t} className="project-tag">{t}</span>
              ))}
            </div>
          </Link>
        ))}
      </section>
      {projects.length === 0 && <p style={{ color: "var(--text-secondary)" }}>Projects coming soon.</p>}
    </div>
  );
}
