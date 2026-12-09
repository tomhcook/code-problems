import Link from "next/link";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllPosts, getPost } from "../../../lib/blog";
import CopyCodeButtons from "../CopyCodeButtons";
import { SITE_URL, OG_IMAGE, EMAIL, LINKEDIN_URL, ASTERION_URL } from "../../../lib/site";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "Post Not Found" };
  const url = `${SITE_URL}/blog/${post.slug}`;
  const title = `${post.title} | Thomas Cook`;
  return {
    title,
    description: post.summary,
    authors: [{ name: "Thomas Cook", url: `${SITE_URL}/cv` }],
    alternates: { canonical: url },
    openGraph: {
      title,
      description: post.summary,
      url,
      siteName: "Thomas Cook — Software Engineer",
      type: "article",
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Thomas Cook, Software Engineer" }],
    },
    twitter: { card: "summary_large_image", title, description: post.summary, images: [OG_IMAGE] },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const url = `${SITE_URL}/blog/${post.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    author: { "@type": "Person", "@id": `${SITE_URL}/#person`, name: "Thomas Cook", url: `${SITE_URL}/cv` },
    datePublished: post.date,
    dateModified: post.date,
    mainEntityOfPage: url,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="container" style={{ maxWidth: "860px" }}>
        <p style={{ fontSize: "13px", marginBottom: "8px" }}>
          <Link href="/blog">Blog</Link> / {post.slug}
        </p>
        <h1 style={{ fontSize: "28px", lineHeight: 1.25, marginBottom: "8px" }}>{post.title}</h1>
        <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "24px" }}>
          By Thomas Cook · {post.date}
        </p>
        <CopyCodeButtons />
        <article className="markdown-body" dangerouslySetInnerHTML={{ __html: post.html }} />
        <p style={{ marginTop: "24px" }}>
          <a href={ASTERION_URL} target="_blank" rel="noopener" className="profile-edit-btn" data-goatcounter-click="blog-to-asterionspace">
            Try Asterion Space
          </a>
        </p>
      </div>
      <div className="container" style={{ paddingTop: 0, maxWidth: "860px" }}>
        <aside className="author-box" aria-label="About the author">
          <div className="author-avatar" aria-hidden="true">TC</div>
          <div>
            <p className="author-name">Written by Thomas Cook</p>
            <p className="author-line">Software engineer in Lincoln, UK, working with C#/.NET, React, Azure and AWS.</p>
            <p className="author-links">
              <Link href="/cv" data-goatcounter-click="blog-to-cv">See the full CV</Link>
              {" · "}
              <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" data-goatcounter-click="blog-linkedin">LinkedIn</a>
              {" · "}
              <a href={`mailto:${EMAIL}`} data-goatcounter-click="blog-email">Email</a>
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
