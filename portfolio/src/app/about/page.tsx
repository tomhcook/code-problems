import Link from "next/link";
import { Metadata } from "next";
import { SITE_URL, OG_IMAGE, EMAIL, LINKEDIN_URL, GITHUB_URL, ASTERION_URL } from "../../lib/site";

const TITLE = "About & Contact | Thomas Cook, Software Engineer";
const DESCRIPTION = "About Thomas Cook, a software engineer in Lincoln, UK working with C#/.NET, React, TypeScript, Azure and AWS, and how to get in touch.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}/about`, images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Thomas Cook, Software Engineer" }] },
};

export default function AboutPage() {
  return (
    <div className="container" style={{ maxWidth: "820px" }}>
      <h1 style={{ fontSize: "26px", fontWeight: 600, marginBottom: "12px" }}>About me</h1>
      <div className="markdown-body">
        <p>
          I&#39;m Thomas Cook, a software engineer based in Lincoln, UK. I work across the stack: backend services and APIs
          in C# and .NET, web front ends in React and TypeScript, and cross-platform mobile apps with .NET MAUI. I have also
          worked with AWS and Azure, infrastructure as code with Terraform, and performance testing with k6.
        </p>
        <p>
          I like work where correctness and reliability matter: testing, performance, automated deployment, and making
          messy real-world data behave. Outside of my day job I build my own projects, such as{" "}
          <a href={ASTERION_URL} target="_blank" rel="noopener">Asterion Space</a>, a live astronomy and satellite
          tracking app, and write about them.
        </p>
        <h2>Where to look</h2>
        <ul>
          <li><Link href="/solutions/casestudies">Case studies</Link>: the problem, what I did and the measured result</li>
          <li><Link href="/cv">CV</Link>: experience, skills and a downloadable PDF</li>
          <li><Link href="/blog">Blog</Link>: write-ups of the interesting problems</li>
          <li><Link href="/projects">Side projects</Link>: things I build in my own time</li>
        </ul>
        <h2 id="contact">Get in touch</h2>
        <p>The quickest way to reach me is email. I am also on LinkedIn and GitHub.</p>
      </div>
      <div className="hero-cta-row" style={{ marginTop: "8px" }}>
        <a href={`mailto:${EMAIL}`} className="profile-edit-btn" data-goatcounter-click="about-email">{EMAIL}</a>
        <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="profile-edit-btn" data-goatcounter-click="about-linkedin">LinkedIn</a>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="profile-edit-btn" data-goatcounter-click="about-github">GitHub</a>
      </div>
    </div>
  );
}
