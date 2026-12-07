import Head from "@docusaurus/Head";
import Link from "@docusaurus/Link";
import { MinusIcon, PlusIcon } from "@heroicons/react/24/outline";
import { BoltIcon } from "@heroicons/react/24/solid";
import Layout from "@theme/Layout";
import clsx from "clsx";
import type React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { CtaBand, Footer, NreHeadAssets, NreShell } from "./Chrome";
import "./blog.css";

/*
 * Blog pages in the DESIGN.md system: the shell every blog route shares, the
 * list head, the topic bar, the cover image and the pager.
 */

export type BlogTag = { label: string; permalink: string; count?: number };

/** Nav on top, one page sheet, the shared footer. List pages add the closing band. */
export function BlogShell({
  children,
  cta = false,
  ...layoutProps
}: {
  children: React.ReactNode;
  cta?: boolean;
} & Omit<React.ComponentProps<typeof Layout>, "children">) {
  return (
    <>
      <NreHeadAssets />
      <Head>
        {/* the widgets embedded in posts use medium and bold weights */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@500;600;700&display=swap"
        />
        {/* the site paints blog routes dark through these html classes; the doubled
            class outranks those rules and puts the canvas back */}
        <style>{`
          html.blog-wrapper.blog-wrapper,
          html.blog-wrapper.blog-wrapper body,
          html.blog-wrapper.blog-wrapper #__docusaurus {
            background-color: #efeeea !important;
          }
        `}</style>
      </Head>
      <Layout {...layoutProps}>
        <main className="flex-1" itemScope itemType="https://schema.org/Blog">
          <NreShell>
            <div className="nre-page nre-blog">
              {children}
              {cta && <CtaBand />}
              <Footer />
            </div>
          </NreShell>
        </main>
      </Layout>
    </>
  );
}

/** Section head of a list page: kicker and page title on the left, a short lead on the right. */
export function BlogHead({
  kicker = "Blog",
  title,
  children,
}: {
  kicker?: string;
  title: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="nre-section-head nre-blog-head">
      <div>
        <p className="nre-kicker nre-section-head__kicker">{kicker}</p>
        <h1 className="nre-display-lg">{title}</h1>
      </div>
      {children && <div className="nre-section-head__side">{children}</div>}
    </header>
  );
}

/** The blog's standing intro, shared by the list and the topic pages. */
export function BlogIntro() {
  return (
    <p className="nre-body-md nre-muted nre-blog-head__lead">
      Technical articles and best practices on building autonomous AI agents - Comprehensive guides
      on agent design, LLM integration, reasoning capabilities, and app development with the
      VoltAgent.
    </p>
  );
}

/** How many tags the filter row shows before the rest moves behind "More tags". */
const TOP_TAGS = 8;

/**
 * Topic filter in one row: "All Posts", the most used tags, then "More tags",
 * which opens the remaining ones in a row below. The current one is a black
 * cell. The row never wraps; when it runs out of width it scrolls sideways.
 */
export function BlogTagBar({ tags, active }: { tags: BlogTag[]; active?: string }) {
  const [open, setOpen] = useState(false);
  const restId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const current = active?.toLowerCase();
  const isCurrent = (tag: BlogTag) => tag.label.toLowerCase() === current;

  // most used first; the sort is stable, so equal counts keep their order
  const ranked = [...tags].sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
  const rest = ranked.slice(TOP_TAGS);
  // a current tag from the remaining ones joins the row, so the page always shows where it is
  const currentRest = rest.find(isCurrent);
  const row = currentRest ? [...ranked.slice(0, TOP_TAGS), currentRest] : ranked.slice(0, TOP_TAGS);

  // on a narrow screen the current tag can sit past the edge of the row: bring it in,
  // on load and again whenever the row changes width
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const reveal = () => {
      const item = scroller.querySelector<HTMLElement>(".is-active");
      if (!item) return;
      const right = item.getBoundingClientRect().right - scroller.getBoundingClientRect().left;
      if (right > scroller.clientWidth) scroller.scrollLeft += right - scroller.clientWidth;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="nre-blog-tags" aria-label="Blog topics">
      <div className="nre-blog-tags__row">
        <div ref={scrollRef} className="nre-blog-tags__scroll">
          <Link
            to="/blog"
            className={clsx("nre-blog-tags__item", !current && "is-active")}
            aria-current={current ? undefined : "page"}
          >
            All Posts
          </Link>
          {row.map((tag) => (
            <Link
              key={tag.permalink}
              to={tag.permalink}
              className={clsx("nre-blog-tags__item", isCurrent(tag) && "is-active")}
              aria-current={isCurrent(tag) ? "page" : undefined}
            >
              {tag.label}
            </Link>
          ))}
        </div>
        {rest.length > 0 && (
          <button
            type="button"
            className="nre-blog-tags__item nre-blog-tags__more"
            aria-expanded={open}
            aria-controls={restId}
            onClick={() => setOpen((value) => !value)}
          >
            More tags
            {open ? (
              <MinusIcon strokeWidth={1} aria-hidden="true" />
            ) : (
              <PlusIcon strokeWidth={1} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {rest.length > 0 && (
        <div id={restId} className="nre-blog-tags__rest" hidden={!open}>
          {rest.map((tag) => (
            <Link
              key={tag.permalink}
              to={tag.permalink}
              className="nre-blog-tags__link"
              aria-current={isCurrent(tag) ? "page" : undefined}
            >
              {tag.label}
              {tag.count !== undefined && <span className="nre-muted">{tag.count}</span>}
            </Link>
          ))}
          <Link to="/blog/tags" className="nre-blog-tags__link nre-blog-tags__all">
            All topics →
          </Link>
        </div>
      )}
    </nav>
  );
}

/**
 * Cover image of a post. A post without a cover, or one whose cover fails to
 * load, gets a stone panel with the bolt instead of a broken image.
 */
export function BlogCover({
  src,
  alt,
  className,
  eager = false,
}: {
  src?: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // an image that failed before hydration never fires onError, so check it once
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  return (
    <span className={clsx("nre-blog-cover", className)}>
      {src && !failed ? (
        <img
          ref={ref}
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <BoltIcon className="nre-blog-cover__bolt" aria-hidden="true" />
      )}
    </span>
  );
}

export type BlogPagerLink = { to: string; label: string; title?: string };

/** Newer on the left, older on the right, as two cells of one hairline row. */
export function BlogPager({
  ariaLabel,
  newer,
  older,
}: {
  ariaLabel: string;
  newer?: BlogPagerLink;
  older?: BlogPagerLink;
}) {
  if (!newer && !older) return null;
  return (
    <nav className="nre-blog-pager" aria-label={ariaLabel}>
      {newer ? (
        <Link to={newer.to} className="nre-blog-pager__cell">
          <span className="nre-label nre-muted">{newer.label}</span>
          {newer.title && <span className="nre-heading-sm">{newer.title}</span>}
        </Link>
      ) : (
        <span className="nre-blog-pager__cell" aria-hidden="true" />
      )}
      {older ? (
        <Link to={older.to} className="nre-blog-pager__cell nre-blog-pager__cell--next">
          <span className="nre-label nre-muted">{older.label}</span>
          {older.title && <span className="nre-heading-sm">{older.title}</span>}
        </Link>
      ) : (
        <span className="nre-blog-pager__cell" aria-hidden="true" />
      )}
    </nav>
  );
}

/** "Sep 8, 2025". Fixed to UTC so the server and the browser print the same day. */
export function formatBlogDate(date: string): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Author page route for an author key from authors.yml. */
export function blogAuthorPath(key: string): string {
  return `/blog/author/${key.toLowerCase().replace(/_/g, "-")}`;
}
