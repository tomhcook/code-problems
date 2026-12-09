import Link from "next/link";
import { getAllSolutions } from "../lib/solutions";
import { getAllProjects } from "../lib/projects";
import { getAllPosts } from "../lib/blog";
import { KNOWS_ABOUT, EMAIL, LINKEDIN_URL, GITHUB_URL, assetPath } from "../lib/site";

const FEATURED_SKILLS = [
  "C#", ".NET Core", "ASP.NET Core", ".NET MAUI", "React", "TypeScript", "Angular", "Node.js",
  "Python", "Go", "SQL Server", "PostgreSQL", "Azure", "AWS", "Docker", "Kubernetes", "Terraform", "k6 load testing",
].filter((s) => KNOWS_ABOUT.includes(s));

export default function Landing() {
  const solutions = getAllSolutions();
  const caseStudies = solutions.filter((s) => s.categoryLabel === "Case Studies");
  const challengeCount = solutions.length - caseStudies.length;
  const projects = getAllProjects();
  const posts = getAllPosts();

  const projectCaseStudySlugs = new Set(projects.map((p) => p.caseStudy).filter(Boolean));
  const featuredProjects = projects.filter((p) => p.featured).slice(0, 3);
  const featuredStudies = caseStudies
    .filter((s) => !projectCaseStudySlugs.has(s.slug))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  return (
    <div className="container" style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      {/* Profile header with GitHub-style tabs */}
      <section className="repo-header" style={{ paddingBottom: 0, marginBottom: 0 }}>
        <div className="repo-title-row" style={{ fontSize: "16px", marginBottom: "16px" }}>
          <Link href="/cv" className="repo-owner">Thomas_Cook</Link>
          <span>/</span>
          <span className="repo-name">Overview</span>
          <span className="repo-badge">Public</span>
        </div>
        <nav className="github-tabs" aria-label="Site sections">
          <Link href="/" className="github-tab-btn active" style={{ textDecoration: "none" }}>Overview</Link>
          <Link href="/solutions/casestudies" className="github-tab-btn" style={{ textDecoration: "none" }}>
            <span>Case studies</span><span className="github-tab-count">{caseStudies.length}</span>
          </Link>
          <Link href="/projects" className="github-tab-btn" style={{ textDecoration: "none" }}>
            <span>Side projects</span><span className="github-tab-count">{projects.length}</span>
          </Link>
          <Link href="/blog" className="github-tab-btn" style={{ textDecoration: "none" }}>
            <span>Blog</span><span className="github-tab-count">{posts.length}</span>
          </Link>
          <Link href="/solutions" className="github-tab-btn" style={{ textDecoration: "none" }}>
            <span>Code challenges</span><span className="github-tab-count">{challengeCount}</span>
          </Link>
          <Link href="/cv" className="github-tab-btn" style={{ textDecoration: "none" }}>Resume</Link>
        </nav>
      </section>

      {/* README card */}
      <section className="markdown-card" style={{ marginBottom: 0 }}>
        <div className="markdown-card-header"><span>README.md</span></div>
        <div className="markdown-card-body markdown-body" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <h1 style={{ borderBottom: "none", margin: 0, fontSize: "26px", color: "var(--text-primary)" }}>
              Hi, I&#39;m Thomas Cook 👋
            </h1>
            <p style={{ margin: "10px 0 0", color: "var(--text-primary)", fontSize: "15px", lineHeight: 1.65, maxWidth: "760px" }}>
              I&#39;m a software engineer in Lincoln, UK. I build backend services, web apps and mobile apps with
              C#/.NET, React and TypeScript, and I care about performance, testing and shipping reliably.
              Currently a Software Engineer at <strong>HWM Global</strong>, and I write about the problems I solve.
            </p>
          </div>

          <div className="hero-cta-row">
            <Link href="/cv" className="profile-edit-btn" data-goatcounter-click="home-cv">View CV</Link>
            <a href={`mailto:${EMAIL}`} className="profile-edit-btn" data-goatcounter-click="home-email">Email me</a>
            <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="profile-edit-btn" data-goatcounter-click="home-linkedin">LinkedIn</a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="profile-edit-btn" data-goatcounter-click="home-github">GitHub</a>
          </div>

          <div className="project-tags">
            {FEATURED_SKILLS.map((s) => (
              <span key={s} className="project-tag">{s}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Featured case studies */}
      {featuredStudies.length > 0 && (
        <section>
          <div className="section-heading-row">
            <h2>Selected work</h2>
            <Link href="/solutions/casestudies">All case studies →</Link>
          </div>
          <div className="pinned-grid">
            {featuredStudies.map((s) => (
              <Link key={s.slug} href={`/solutions/casestudies/${s.slug}`} className="pinned-card" style={{ textDecoration: "none" }} data-goatcounter-click={`home-casestudy-${s.slug}`}>
                <div>
                  <div className="pinned-card-title">
                    <span style={{ color: "var(--accent-secondary)", fontWeight: 600 }}>{s.title}</span>
                  </div>
                  {s.caseStudyMeta?.milestone && (
                    <p className="pinned-card-desc" style={{ color: "var(--color-success-fg)", fontWeight: 600 }}>
                      {s.caseStudyMeta.milestone}
                    </p>
                  )}
                  <p className="pinned-card-desc">{s.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Side projects (secondary) */}
      {featuredProjects.length > 0 && (
        <section>
          <div className="section-heading-row">
            <h2>Side projects</h2>
            <Link href="/projects">All side projects →</Link>
          </div>
          <div className="pinned-grid">
            {featuredProjects.map((p) => (
              <Link key={p.slug} href={`/projects/${p.slug}`} className="pinned-card project-card" style={{ textDecoration: "none" }} data-goatcounter-click={`home-project-${p.slug}`}>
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
                  {p.stack.slice(0, 4).map((t) => (
                    <span key={t} className="project-tag">{t}</span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest writing */}
      {posts.length > 0 && (
        <section>
          <div className="section-heading-row">
            <h2>Latest writing</h2>
            <Link href="/blog">All posts →</Link>
          </div>
          <ul className="post-list">
            {posts.slice(0, 3).map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} data-goatcounter-click={`home-blog-${p.slug}`}>{p.title}</Link>
                <span>{p.date}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
