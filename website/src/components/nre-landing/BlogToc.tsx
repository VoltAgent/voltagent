import Link from "@docusaurus/Link";
import type { TOCItem } from "@docusaurus/mdx-loader";
import { useThemeConfig } from "@docusaurus/theme-common";
import {
  type TOCTreeNode,
  useBlogPost,
  useFilteredAndTreeifiedTOC,
} from "@docusaurus/theme-common/internal";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { MinusIcon, PlusIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { useEffect, useState } from "react";

/*
 * Side column of a blog post: the table of contents with the heading in view
 * marked, and the share links. Docs keep the theme TOC; this one is blog only.
 */

type TocProps = { toc: readonly TOCItem[]; minHeadingLevel?: number; maxHeadingLevel?: number };

/** Headings start to count as "in view" this far below the sticky nav. */
const ACTIVE_OFFSET = 96;

function useTocTree({ toc, minHeadingLevel, maxHeadingLevel }: TocProps) {
  const { tableOfContents } = useThemeConfig();
  return useFilteredAndTreeifiedTOC({
    toc,
    minHeadingLevel: minHeadingLevel ?? tableOfContents.minHeadingLevel,
    maxHeadingLevel: maxHeadingLevel ?? tableOfContents.maxHeadingLevel,
  });
}

function flatten(tree: readonly TOCTreeNode[]): string[] {
  return tree.flatMap((node) => [node.id, ...flatten(node.children)]);
}

/** Id of the last listed heading that has scrolled past the top of the viewport. */
function useActiveHeading(ids: string[]): string {
  const [active, setActive] = useState("");
  const key = ids.join("|");

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands in for the id list
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = "";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= ACTIVE_OFFSET) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [key]);

  return active;
}

function TocTree({
  tree,
  active,
  nested = false,
}: {
  tree: readonly TOCTreeNode[];
  active: string;
  nested?: boolean;
}) {
  if (tree.length === 0) return null;
  return (
    <ul className={clsx("nre-blog-toc__list", nested && "nre-blog-toc__list--nested")}>
      {tree.map((heading) => (
        <li key={heading.id}>
          <Link
            to={`#${heading.id}`}
            className={clsx("nre-blog-toc__link", heading.id === active && "is-active")}
            // biome-ignore lint/security/noDangerouslySetInnerHtml: heading HTML comes from the MDX compiler
            dangerouslySetInnerHTML={{ __html: heading.value }}
          />
          <TocTree tree={heading.children} active={active} nested />
        </li>
      ))}
    </ul>
  );
}

/** Desktop: the list in the side column. */
export function BlogToc(props: TocProps) {
  const tree = useTocTree(props);
  const active = useActiveHeading(flatten(tree));
  if (tree.length === 0) return null;
  return (
    <nav className="nre-blog-toc" aria-label="Table of Contents">
      <p className="nre-label nre-muted nre-blog-toc__title">Table of Contents</p>
      <TocTree tree={tree} active={active} />
    </nav>
  );
}

/** Tablet and phone: the same list behind one hairline row above the article. */
export function BlogTocMobile(props: TocProps) {
  const tree = useTocTree(props);
  if (tree.length === 0) return null;
  return (
    <details className="nre-blog-toc-m">
      <summary>
        <span className="nre-label">Table of Contents</span>
        <PlusIcon className="nre-blog-toc-m__plus" strokeWidth={1} aria-hidden="true" />
        <MinusIcon className="nre-blog-toc-m__minus" strokeWidth={1} aria-hidden="true" />
      </summary>
      <nav aria-label="Table of Contents">
        <TocTree tree={tree} active="" />
      </nav>
    </details>
  );
}

const toQuery = (params: Record<string, string | boolean | undefined>) =>
  Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&");

/** Share on LinkedIn, share on X, copy the link. Three flush square cells. */
export function BlogShare({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const { metadata } = useBlogPost();
  const { permalink, title, description } = metadata;
  const {
    siteConfig: { url },
  } = useDocusaurusContext();

  const fullUrl = `${url}${permalink}`;
  const siteName = new URL(url).hostname;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className={clsx("nre-blog-share", className)}>
      <p className="nre-label nre-muted nre-blog-share__title">Share</p>
      <div className="nre-blog-share__row">
        <a
          href={`https://linkedin.com/shareArticle?${toQuery({
            url: fullUrl,
            mini: true,
            title,
            summary: description || "",
            source: siteName,
          })}`}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="nre-blog-share__btn"
          title="Share on LinkedIn"
          aria-label="Share on LinkedIn"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19a.66.66 0 000 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z" />
          </svg>
        </a>
        <a
          href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
            fullUrl,
          )}&text=${encodeURIComponent(title)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="nre-blog-share__btn"
          title="Share on X (Twitter)"
          aria-label="Share on X (Twitter)"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="nre-blog-share__btn nre-blog-share__btn--copy"
          title="Copy URL"
          aria-label="Copy URL"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
            aria-hidden="true"
          >
            <rect x="9" y="9" width="12" height="12" />
            <path d="M5 15H3V3h12v2" />
          </svg>
          <span className="nre-label" aria-live="polite">
            {copied ? "Copied!" : "Copy URL"}
          </span>
        </button>
      </div>
    </div>
  );
}
