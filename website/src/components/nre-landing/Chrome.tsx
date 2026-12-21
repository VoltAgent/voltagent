import Head from "@docusaurus/Head";
import Link from "@docusaurus/Link";
import type React from "react";
import { LogoMark } from "./Logo";
import { NreNav } from "./NreNav";
import { PixelPulse } from "./PixelPulse";
import "./nre.css";

/*
 * Page chrome shared by every page drawn in the DESIGN.md system: the font
 * and ground setup, the nav, the closing band and the footer.
 */

const GITHUB_URL = "https://github.com/voltagent/voltagent";
const DISCORD_URL = "https://s.voltagent.dev/discord";
const X_URL = "https://x.com/voltagent_dev";

/** Docusaurus emits html attributes during SSR, but skips inline Head styles. */
export function NreHeadAssets() {
  return (
    <Head htmlAttributes={{ "data-nre-canvas": "light" }}>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300;400&display=swap"
      />
    </Head>
  );
}

/** The `.nre` scope with the nav on top. Pages put their sections inside. */
export function NreShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="nre">
      <NreNav />
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* CTA band                                                            */
/* ------------------------------------------------------------------ */

export function CtaBand() {
  return (
    <section className="nre-band nre-band--bleed">
      <div className="nre-cta">
        <div className="nre-cta__art">
          <PixelPulse className="nre-cta__canvas" />
        </div>
        <div className="nre-cta__text">
          <h2 className="nre-display-lg">Ship your first AI agent today.</h2>
          <hr className="nre-cta__rule" />
          <p className="nre-body-lg">
            Create a project with one command, open VoltOps, and watch your agent think.
          </p>
          <div className="nre-btn-row">
            <Link to="/docs/" className="nre-btn nre-btn--dark">
              Start building
            </Link>
            <Link to="https://cal.com/voltagent/demo" className="nre-btn nre-btn--outline-mint">
              Book a demo
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

const FOOTER_GROUPS: Array<{ heading: string; links: Array<[string, string]> }> = [
  {
    heading: "Product",
    links: [
      ["VoltAgent", "/docs/"],
      ["VoltOps", "/voltops-llm-observability/"],
      ["Deployment", "/voltops/deployment/"],
      ["Pricing", "/pricing/"],
      ["Releases", "https://github.com/voltagent/voltagent/releases"],
    ],
  },
  {
    heading: "Resources",
    links: [
      ["Getting Started", "/docs/quick-start/"],
      ["Blog", "/blog/"],
      ["Changelog", "https://github.com/voltagent/voltagent/blob/main/packages/core/CHANGELOG.md"],
      ["Docs", "/docs/"],
      ["Tutorial", "https://voltagent.dev/tutorial/introduction/"],
      ["llms.txt", "https://voltagent.dev/llms.txt"],
    ],
  },
  {
    heading: "Community",
    links: [
      ["Contributing", "/docs/community/contributing/"],
      ["About us", "/about/"],
      ["OSS Friends", "/oss-friends"],
    ],
  },
  {
    heading: "Follow",
    links: [
      ["GitHub", GITHUB_URL],
      ["Discord", DISCORD_URL],
      ["X", X_URL],
      ["Reddit", "https://www.reddit.com/r/VoltAgent/"],
      ["LinkedIn", "https://linkedin.com/company/voltagent"],
      ["YouTube", "https://www.youtube.com/@VoltAgent_dev"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="nre-footer">
      <div className="nre-footer__top">
        <div className="nre-footer__brand">
          <Link to="/" className="nre-footer__logo" aria-label="VoltAgent home">
            <LogoMark />
            <span>voltagent</span>
          </Link>
          <p className="nre-body-md nre-muted">
            VoltAgent is open source and community driven. Build, observe and ship AI agents in
            TypeScript.
          </p>
          <a className="nre-footer__mail" href="mailto:info@voltagent.dev">
            info@voltagent.dev
          </a>
        </div>
        {FOOTER_GROUPS.map((group) => (
          <div key={group.heading} className="nre-footer__group">
            <p className="nre-label nre-muted nre-footer__heading">{group.heading}</p>
            {group.links.map(([label, to]) => (
              <Link key={label} to={to} className="nre-footer__link">
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="nre-footer__legal nre-body-md">
        <span>VoltAgent Inc. © {new Date().getFullYear()}</span>
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms of Service</Link>
      </div>
    </footer>
  );
}
