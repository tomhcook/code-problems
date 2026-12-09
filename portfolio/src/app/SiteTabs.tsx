"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface SiteTabCounts {
  caseStudies: number;
  projects: number;
  posts: number;
  challenges: number;
}

type TabId = "overview" | "casestudies" | "projects" | "blog" | "challenges" | "resume";

function activeTab(pathname: string): TabId | null {
  const p = pathname.replace(/\/+$/, "") || "/";
  if (p === "/") return "overview";
  if (p.startsWith("/solutions/casestudies")) return "casestudies";
  if (p.startsWith("/solutions")) return "challenges";
  if (p.startsWith("/projects")) return "projects";
  if (p.startsWith("/blog")) return "blog";
  if (p.startsWith("/cv")) return "resume";
  return null; // e.g. /about: no tab is active
}

// Lives in the root layout, so it persists between pages and the underline slides instead of jumping.
export default function SiteTabs({ counts }: { counts: SiteTabCounts }) {
  const pathname = usePathname();
  const active = activeTab(pathname);
  const barRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<TabId, HTMLAnchorElement | null>>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);
  const [animate, setAnimate] = useState(false);

  const tabs: { id: TabId; href: string; label: string; count?: number }[] = [
    { id: "overview", href: "/", label: "Overview" },
    { id: "casestudies", href: "/solutions/casestudies", label: "Case studies", count: counts.caseStudies },
    { id: "projects", href: "/projects", label: "Side projects", count: counts.projects },
    { id: "blog", href: "/blog", label: "Blog", count: counts.posts },
    { id: "challenges", href: "/solutions", label: "Code challenges", count: counts.challenges },
    { id: "resume", href: "/cv", label: "Resume" },
  ];

  const measure = () => {
    const el = active ? tabRefs.current[active] : null;
    if (!el) {
      setIndicator(null);
      return;
    }
    setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    // On small screens the bar scrolls sideways: keep the active tab in view.
    const bar = barRef.current;
    if (bar) {
      const target = el.offsetLeft - (bar.clientWidth - el.offsetWidth) / 2;
      bar.scrollTo({ left: Math.max(0, target), behavior: animate ? "smooth" : "auto" });
    }
  };

  useLayoutEffect(measure, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Turn transitions on only after the first placement so the underline doesn't fly in from the left.
    const id = requestAnimationFrame(() => setAnimate(true));
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", onResize);
    };
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="site-tabs-wrap">
      <nav className="site-tabs" ref={barRef} aria-label="Site sections">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={t.href}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            className={`site-tab${active === t.id ? " active" : ""}`}
            aria-current={active === t.id ? "page" : undefined}
          >
            <span>{t.label}</span>
            {typeof t.count === "number" && <span className="github-tab-count">{t.count}</span>}
          </Link>
        ))}
        <span
          className="site-tab-indicator"
          aria-hidden="true"
          style={{
            transform: `translateX(${indicator?.left ?? 0}px)`,
            width: indicator?.width ?? 0,
            opacity: indicator ? 1 : 0,
            transition: animate ? "transform 0.28s cubic-bezier(0.4, 0, 0.2, 1), width 0.28s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s" : "none",
          }}
        />
      </nav>
    </div>
  );
}
