// Single source of truth for site-wide constants.
// Hosting stays on GitHub Pages; do not change SITE_URL without updating next.config.ts.
export const SITE_URL = "https://tomhcook.github.io/code-problems";
export const SITE_NAME = "Thomas Cook — Software Engineer";
export const EMAIL = "thomascook0404@outlook.com";
export const LINKEDIN_URL = "https://www.linkedin.com/in/thomas-cook-se/";
export const GITHUB_URL = "https://github.com/tomhcook";
export const ASTERION_URL = "https://asterionspace.co.uk";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;
// Bump this whenever CV content changes (shown on /cv and used as dateModified).
export const CV_LAST_UPDATED = "2026-11-16";

export const KNOWS_ABOUT = [
  "C#", ".NET Core", "ASP.NET Core", ".NET MAUI", "React", "Angular", "TypeScript",
  "Node.js", "Python", "Go", "SQL Server", "PostgreSQL", "MySQL", "DynamoDB",
  "Azure", "Azure DevOps", "AWS", "Docker", "Kubernetes", "Terraform", "CloudFormation",
  "CI/CD", "k6 load testing", "Generative AI integrations",
];

// GitHub Pages serves the site under /code-problems in production; use for plain <img>/<a> asset paths.
export const BASE_PATH = process.env.NODE_ENV === "production" ? "/code-problems" : "";
export const assetPath = (p: string) => `${BASE_PATH}/${p.replace(/^\//, "")}`;
