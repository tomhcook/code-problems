import Link from "next/link";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllProjects, getProject } from "../../../lib/projects";
import { SITE_URL, OG_IMAGE, assetPath } from "../../../lib/site";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllProjects().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return { title: "Project Not Found" };
  const url = `${SITE_URL}/projects/${p.slug}`;
  const title = `${p.title} | Projects | Thomas Cook`;
  const image = p.image ? `${SITE_URL}/${p.image}` : OG_IMAGE;
  return {
    title,
    description: p.tagline,
    alternates: { canonical: url },
    openGraph: { title, description: p.tagline, url, type: "article", images: [{ url: image, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: "summary_large_image", title, description: p.tagline, images: [image] },
  };
}

export default async function ProjectPage({ params }: PageProps) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();

  return (
    <div className="container" style={{ maxWidth: "920px" }}>
      <p style={{ fontSize: "13px", marginBottom: "8px" }}>
        <Link href="/projects">Projects</Link> / {p.slug}
      </p>
      <h1 style={{ fontSize: "28px", lineHeight: 1.25, marginBottom: "8px" }}>
        {p.title} {p.status && <span className="repo-badge" style={{ verticalAlign: "middle" }}>{p.status}</span>}
      </h1>
      <p style={{ color: "var(--text-secondary)", fontSize: "15px", marginBottom: "16px" }}>{p.tagline}</p>

      <div className="project-actions">
        {p.url && (
          <a href={p.url} target="_blank" rel="noopener" className="profile-edit-btn" data-goatcounter-click={`project-visit-${p.slug}`}>
            Visit {p.url.replace(/^https?:\/\//, "")}
          </a>
        )}
        {p.caseStudy && (
          <Link href={`/solutions/casestudies/${p.caseStudy}`} className="profile-edit-btn" data-goatcounter-click={`project-casestudy-${p.slug}`}>
            Read the case study
          </Link>
        )}
        {p.blog && (
          <Link href={`/blog/${p.blog}`} className="profile-edit-btn" data-goatcounter-click={`project-blog-${p.slug}`}>
            Read the blog post
          </Link>
        )}
        {p.repoUrl && (
          <a href={p.repoUrl} target="_blank" rel="noopener noreferrer" className="profile-edit-btn" data-goatcounter-click={`project-repo-${p.slug}`}>
            Source on GitHub
          </a>
        )}
      </div>

      {p.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={assetPath(p.image)} alt={`${p.title} preview`} className="project-hero-img" />
      )}

      {p.highlights.length > 0 && (
        <section style={{ marginBottom: "24px" }}>
          <h2 style={{ fontSize: "18px", marginBottom: "8px" }}>Highlights</h2>
          <ul style={{ paddingLeft: "1.2em", lineHeight: 1.7 }}>
            {p.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </section>
      )}

      {p.stack.length > 0 && (
        <section style={{ marginBottom: "24px" }}>
          <h2 style={{ fontSize: "18px", marginBottom: "8px" }}>Built with</h2>
          <div className="project-tags">
            {p.stack.map((t) => (
              <span key={t} className="project-tag">{t}</span>
            ))}
          </div>
        </section>
      )}

      {p.bodyHtml && <article className="markdown-body" dangerouslySetInnerHTML={{ __html: p.bodyHtml }} />}
    </div>
  );
}
