import { ArrowRightIcon, CheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import CodeBlock from "@theme/CodeBlock";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import "./nre.css";
import "./tutorial.css";

/*
 * The blocks the tutorial lessons are written with, in the DESIGN.md system:
 * sections, text, lists, comparisons, callouts, code panels, media frames
 * and the code walkthrough. The layout around them is TutorialLayout.
 */

type Children = { children: React.ReactNode };

/* ------------------------------------------------------------------ */
/* Sections and text                                                   */
/* ------------------------------------------------------------------ */

/**
 * One lesson section: numbered heading and lead on the left third, content on
 * the right. `wide` puts the head on top so the content can fill the sheet.
 */
export function Section({
  title,
  lead,
  wide,
  children,
}: {
  title: React.ReactNode;
  lead?: React.ReactNode;
  wide?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section className={`nre-tut-section${wide ? " nre-tut-section--wide" : ""}`}>
      <header className="nre-tut-section__head">
        <div className="nre-tut-section__sticky">
          <div className="nre-tut-section__title">
            <span className="nre-tut-section__index" aria-hidden="true" />
            <h2 className="nre-heading-md">{title}</h2>
          </div>
          {lead && <p className="nre-body-md nre-muted nre-tut-section__lead">{lead}</p>}
        </div>
      </header>
      <div className="nre-tut-section__body">{children}</div>
    </section>
  );
}

/** A titled group of blocks inside a section. */
export function Block({ title, children }: { title?: React.ReactNode } & Children) {
  return (
    <div className="nre-tut-block">
      {title && <h3 className="nre-heading-sm">{title}</h3>}
      {children}
    </div>
  );
}

export function P({ lg, children }: { lg?: boolean } & Children) {
  return <p className={`${lg ? "nre-body-lg" : "nre-body-md"} nre-tut-p`}>{children}</p>;
}

/** External link in running text. */
export function A({ href, children }: { href: string } & Children) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="nre-tut-link">
      {children}
    </a>
  );
}

/** Row under a wide section: a short title on the left, one paragraph on the right. */
export function Note({ title, children }: { title: React.ReactNode } & Children) {
  return (
    <div className="nre-tut-note">
      <h3 className="nre-heading-sm">{title}</h3>
      <p className="nre-body-md nre-muted">{children}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lists                                                               */
/* ------------------------------------------------------------------ */

type Marker = "square" | "check" | "x" | "warn";

export function List({ cols, children }: { cols?: boolean } & Children) {
  return <ul className={`nre-tut-list${cols ? " nre-tut-list--cols" : ""}`}>{children}</ul>;
}

export function Li({ marker = "square", children }: { marker?: Marker } & Children) {
  return (
    <li className="nre-body-md">
      <span className={`nre-tut-list__marker nre-tut-list__marker--${marker}`} aria-hidden="true">
        {marker === "check" && <CheckIcon strokeWidth={1.5} />}
        {marker === "x" && <XMarkIcon strokeWidth={1.5} />}
        {marker === "warn" && "!"}
      </span>
      <span>{children}</span>
    </li>
  );
}

/** Numbered steps. Each child is a `Step`. */
export function Steps({ children }: Children) {
  return <ol className="nre-tut-steps">{children}</ol>;
}

export function Step({ title, children }: { title?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <li>
      <div className="nre-body-md nre-tut-step">
        {title && <p className="nre-tut-step__title">{title}</p>}
        {children}
      </div>
    </li>
  );
}

/** Smaller second line inside a step. */
export function Sub({ children }: Children) {
  return <p className="nre-tut-step__sub">{children}</p>;
}

/* ------------------------------------------------------------------ */
/* Boxes                                                               */
/* ------------------------------------------------------------------ */

/** Two cells side by side. Children are two `CompareCol`s. */
export function Compare({ children }: Children) {
  return <div className="nre-tut-compare">{children}</div>;
}

export function CompareCol({
  tone,
  title,
  items,
  children,
}: {
  tone: "good" | "bad";
  title: React.ReactNode;
  /** Shorthand for a list marked with a check (good) or a cross (bad). */
  items?: React.ReactNode[];
  children?: React.ReactNode;
}) {
  return (
    <div className={`nre-tut-compare__col nre-tut-compare__col--${tone}`}>
      <h3 className="nre-heading-sm">{title}</h3>
      {items && (
        <List>
          {items.map((item, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static list
            <Li key={i} marker={tone === "good" ? "check" : "x"}>
              {item}
            </Li>
          ))}
        </List>
      )}
      {children}
    </div>
  );
}

export function Callout({
  title,
  outline,
  children,
}: { title?: React.ReactNode; outline?: boolean } & Children) {
  return (
    <div className={`nre-tut-callout${outline ? " nre-tut-callout--outline" : ""}`}>
      {title && <h3 className="nre-heading-sm">{title}</h3>}
      {children}
    </div>
  );
}

/** Two-across titled cells that share their rules. Children are `Cell`s. */
export function Cells({ children }: Children) {
  return <div className="nre-tut-cells">{children}</div>;
}

export function Cell({ title, children }: { title: React.ReactNode } & Children) {
  return (
    <div className="nre-tut-cell">
      <h3 className="nre-heading-sm">{title}</h3>
      {children}
    </div>
  );
}

/** Two-column table: a header pair, then one pair per row. */
export function PairTable({
  head,
  rows,
}: { head: [string, string]; rows: Array<[string, string]> }) {
  return (
    <div className="nre-tut-table">
      <div className="nre-label nre-tut-table__head">{head[0]}</div>
      <div className="nre-label nre-tut-table__head">{head[1]}</div>
      {rows.map(([left, right]) => [
        <div key={left} className="nre-body-md">
          {left}
        </div>,
        <div key={right} className="nre-body-md">
          {right}
        </div>,
      ])}
    </div>
  );
}

/** A short conversation, one row per turn. */
export function Chat({
  turns,
}: { turns: Array<{ who: string; text: React.ReactNode; agent?: boolean }> }) {
  return (
    <div className="nre-tut-chat">
      {turns.map((turn, i) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: static list
          key={i}
          className={`nre-tut-chat__row${turn.agent ? " nre-tut-chat__row--agent" : ""}`}
        >
          <span className="nre-tut-chat__who">{turn.who}</span>
          <span className="nre-body-md nre-tut-chat__text">{turn.text}</span>
        </div>
      ))}
    </div>
  );
}

/** Prompts to try: label, the prompt itself, and what to expect. */
export function Prompts({
  items,
}: { items: Array<{ label: string; prompt: string; note?: string }> }) {
  return (
    <div className="nre-tut-prompts">
      {items.map((item) => (
        <div key={item.label} className="nre-tut-prompt">
          <span className="nre-tut-prompt__label">{item.label}</span>
          <span className="nre-tut-prompt__text">{item.prompt}</span>
          {item.note && <span className="nre-tut-prompt__note">{item.note}</span>}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Code and media                                                      */
/* ------------------------------------------------------------------ */

const LANGUAGE_LABELS: Record<string, string> = {
  typescript: "TypeScript",
  javascript: "JavaScript",
  bash: "Terminal",
  text: "Prompt",
};

/**
 * A code sample on the black code panel. `bare` drops the bar for one-liners,
 * `plain` prints the text as it is (terminal output) without highlighting.
 */
export function Code({
  language = "typescript",
  file,
  bare,
  plain,
  children,
}: {
  language?: string;
  file?: string;
  bare?: boolean;
  plain?: boolean;
  children: string;
}) {
  return (
    <div className={`nre-codepanel nre-tut-code${bare ? " nre-tut-code--bare" : ""}`}>
      {!bare && (
        <div className="nre-codepanel__bar">
          <span>{file ?? LANGUAGE_LABELS[language] ?? language}</span>
          {file && <span>{LANGUAGE_LABELS[language] ?? language}</span>}
        </div>
      )}
      <div className="nre-codepanel__body nre-codeblock">
        {plain ? (
          <pre className="nre-tut-code__plain">
            <code>{children}</code>
          </pre>
        ) : (
          <CodeBlock language={language}>{children}</CodeBlock>
        )}
      </div>
    </div>
  );
}

/**
 * A screenshot or recording at its own ratio, with an optional caption. The
 * pixel size reserves the frame before the file loads.
 */
export function Media({
  src,
  alt,
  caption,
  width,
  height,
}: { src: string; alt: string; caption?: string; width: number; height: number }) {
  return (
    <figure className="nre-tut-media">
      <div className="nre-tut-media__frame">
        <img src={src} alt={alt} width={width} height={height} loading="lazy" />
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export type WalkthroughItem = {
  id: string;
  title: string;
  body: string;
  /** Lines of the sample this part explains, as a CodeBlock range: "4-5,9". */
  lines: string;
};

/**
 * A code sample explained part by part: the home page's option rows beside
 * the code panel. Hover, focus or click a row to highlight its lines.
 */
export function Walkthrough({
  file,
  code,
  items,
  label,
  centered,
}: {
  file: string;
  code: string;
  items: WalkthroughItem[];
  label: string;
  /** Center a short sample in a panel that is taller than the code. */
  centered?: boolean;
}) {
  const [activeId, setActiveId] = useState(items[0].id);
  const active = items.find((item) => item.id === activeId) ?? items[0];
  const bodyRef = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  // Keep the highlighted lines in view once the reader has picked a row.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the selection changes
  useEffect(() => {
    if (!touched.current) return;
    const line = bodyRef.current?.querySelector<HTMLElement>(".theme-code-block-highlighted-line");
    if (!line) return;
    // Stacked layout only: the code sits below the rows, out of view.
    if (!window.matchMedia("(max-width: 991px)").matches) return;
    const { top, bottom } = line.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      window.scrollBy({ top: top - 96, behavior: "smooth" });
    }
  }, [activeId]);

  const select = (id: string, scroll: boolean) => {
    touched.current = scroll;
    setActiveId(id);
  };

  return (
    <div className="nre-toolkit nre-tut-walk">
      <div className="nre-options" role="tablist" aria-label={label}>
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === activeId}
            className={`nre-option${item.id === activeId ? " is-active" : ""}`}
            onClick={() => select(item.id, true)}
            onMouseEnter={() => select(item.id, false)}
            onFocus={() => select(item.id, false)}
          >
            <span className="nre-option__index">{String(i + 1).padStart(2, "0")}</span>
            <span className="nre-option__text">
              <span className="nre-heading-sm">{item.title}</span>
              <span className="nre-body-md nre-option__body">{item.body}</span>
            </span>
            <ArrowRightIcon className="nre-option__arrow" strokeWidth={1.2} />
          </button>
        ))}
      </div>
      <div className={`nre-codepanel${centered ? " nre-codepanel--centered" : ""}`}>
        <div className="nre-codepanel__bar">
          <span>{file}</span>
          <span>TypeScript</span>
        </div>
        <div ref={bodyRef} className="nre-codepanel__body nre-codeblock">
          <CodeBlock language="typescript" metastring={`{${active.lines}}`}>
            {code}
          </CodeBlock>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Closing blocks                                                      */
/* ------------------------------------------------------------------ */

/** The green call to action that closes a lesson. `children` are the buttons. */
export function LessonCta({
  title,
  body,
  meta,
  children,
}: { title: string; body: string; meta?: string } & Children) {
  return (
    <section className="nre-tut-cta">
      <h2 className="nre-heading-lg">{title}</h2>
      <p className="nre-body-lg nre-tut-cta__body">{body}</p>
      <div className="nre-tut-cta__actions">
        <div className="nre-btn-row">{children}</div>
        {meta && <p className="nre-label nre-tut-cta__meta">{meta}</p>}
      </div>
    </section>
  );
}
