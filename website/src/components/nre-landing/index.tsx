import Link from "@docusaurus/Link";
import { ArrowRightIcon, XMarkIcon } from "@heroicons/react/24/outline";
import {
  AccentureLogo,
  AdobeLogo,
  AmazonLogo,
  BayerLogo,
  CognizantLogo,
  InfosysLogo,
  MicrosoftCorpLogo,
  OracleLogo,
  SamsungLogo,
  TataLogo,
  VerizonLogo,
} from "@site/static/img/logos/companies";
import type React from "react";
import { useState } from "react";
import usecases from "../usecases/usecases.json";
import { AgentFlow } from "./AgentFlow";
import { Community, Integrations, Sponsors, Testimonials } from "./CommunitySections";
import { AgentsToolkit, Rag, Supervisor, Workflows } from "./FrameworkSections";
import { GlyphField } from "./GlyphField";
import { LogoMark } from "./Logo";
import { NreNav } from "./NreNav";
import { PixelPulse } from "./PixelPulse";
import { Platform } from "./Platform";
import "./nre.css";

const GITHUB_URL = "https://github.com/voltagent/voltagent";
const DISCORD_URL = "https://s.voltagent.dev/discord";
const X_URL = "https://x.com/voltagent_dev";
const INSTALL_COMMAND = "npm create voltagent-app@latest";

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function CopyCommandButton() {
  const [copied, setCopied] = useState(false);
  const onClick = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_COMMAND);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable, nothing to do */
    }
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className="nre-btn nre-btn--outline-inverse nre-btn--mono"
      aria-label="Copy install command"
    >
      {copied ? "Copied!" : "$ npm create voltagent-app"}
    </button>
  );
}

function Hero() {
  return (
    <section className="nre-hero">
      <div className="nre-hero__inner">
        <div className="nre-hero-card">
          <p className="nre-label nre-hero-card__kicker">The end-to-end</p>
          <h1 className="nre-display-lg">AI Agent Engineering Platform</h1>
          <hr className="nre-hero-card__rule" />
          <p className="nre-body-lg nre-inverse-muted nre-hero-card__lead">
            Build enterprise multi-agent systems with development, observability, and deployment in
            one platform.
          </p>
          <div className="nre-btn-row">
            <Link to="/docs/" className="nre-btn nre-btn--primary">
              Get started
            </Link>
            <CopyCommandButton />
          </div>
        </div>
        <div className="nre-hero__right">
          <AgentFlow />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Problem split                                                       */
/* ------------------------------------------------------------------ */

function Problem() {
  return (
    <section className="nre-split">
      <div className="nre-cell nre-problem">
        <span className="nre-icon-circle">
          <XMarkIcon strokeWidth={1} />
        </span>
        <h2 className="nre-heading-lg">Most agent stacks are a black box once they ship</h2>
        <p className="nre-body-md nre-muted nre-problem__body">
          Prompts, tool calls and memory reads disappear into logs. When an agent loops, stalls or
          hallucinates, teams are left guessing which step went wrong.
        </p>
      </div>
      <div className="nre-cell nre-problem">
        <span className="nre-icon-circle">
          <ArrowRightIcon strokeWidth={1} />
        </span>
        <h2 className="nre-heading-lg">
          We solve this with a framework and an observability layer
        </h2>
        <p className="nre-body-md nre-muted nre-problem__body">
          VoltAgent gives you typed primitives for agents, tools, memory and workflows. VoltOps
          records every run as a trace you can debug, evaluate and deploy from.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Manifesto                                                           */
/* ------------------------------------------------------------------ */

const LOGOS: Array<{ key: string; C: React.ComponentType<{ className?: string }>; w: number }> = [
  { key: "samsung", C: SamsungLogo, w: 120 },
  { key: "microsoft", C: MicrosoftCorpLogo, w: 120 },
  { key: "amazon", C: AmazonLogo, w: 90 },
  { key: "oracle", C: OracleLogo, w: 120 },
  { key: "adobe", C: AdobeLogo, w: 100 },
  { key: "accenture", C: AccentureLogo, w: 120 },
  { key: "verizon", C: VerizonLogo, w: 110 },
  { key: "bayer", C: BayerLogo, w: 56 },
  { key: "infosys", C: InfosysLogo, w: 100 },
  { key: "cognizant", C: CognizantLogo, w: 120 },
  { key: "tata", C: TataLogo, w: 110 },
];

function Manifesto() {
  return (
    <section className="nre-band nre-band--bleed">
      <div className="nre-panel nre-manifesto">
        <GlyphField mode="rain" color="#ffffff" opacity={0.22} className="nre-glyph" />
        <div className="nre-fade" />
        <div className="nre-mission">
          <p className="nre-body-lg nre-mission__kicker">Mission</p>
          <p className="nre-heading-md">
            We give developers full control over AI agents, from the first prompt to the production
            trace.
          </p>
        </div>
        <div className="nre-manifesto__text">
          <hr className="nre-rule-inverse" />
          <p className="nre-body-lg nre-inverse-muted" style={{ marginBottom: 16 }}>
            Manifesto
          </p>
          <p className="nre-heading-md">
            Agents belong in code, not in black-box builders: typed, testable and traceable like any
            other software.
          </p>
        </div>
        <div className="nre-logos">
          <p className="nre-body-lg nre-inverse-muted">Used and tested by developers at</p>
          <div className="nre-logos__mask">
            <div className="nre-logos__track">
              {(["a", "b"] as const).flatMap((copy) =>
                LOGOS.map(({ key, C, w }) => (
                  <span
                    key={`${key}-${copy}`}
                    className="nre-logos__item"
                    style={{ width: w }}
                    aria-hidden={copy === "b"}
                  >
                    <C />
                  </span>
                )),
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Use cases                                                           */
/* ------------------------------------------------------------------ */

type UseCase = { slug: string; title: string; navDescription?: string };

const FEATURED_USECASES = [
  "customer-support-agent",
  "finance-agent",
  "development-agent",
  "legal-agent",
  "hr-agent",
  "marketing-agent",
];

function UseCases() {
  const items = FEATURED_USECASES.map((slug) =>
    (usecases as UseCase[]).find((u) => u.slug === slug),
  ).filter(Boolean) as UseCase[];
  return (
    <section>
      <div className="nre-usecases__head">
        <p className="nre-kicker">Use cases</p>
      </div>
      <div className="nre-usecases">
        <div className="nre-usecases__grid">
          {items.map((u, i) => (
            <Link key={u.slug} to={`/use-cases/${u.slug}/`} className="nre-usecase">
              <span className="nre-usecase__index nre-body-md">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="nre-usecase__body">
                <h3 className="nre-heading-sm" style={{ marginBottom: 8 }}>
                  {u.title}
                </h3>
                <p className="nre-body-md nre-muted">{u.navDescription}</p>
              </div>
            </Link>
          ))}
        </div>
        <div className="nre-audit">
          <h2 className="nre-heading-lg">Traceable agents across every team</h2>
          <hr className="nre-audit__rule" />
          <div className="nre-btn-row">
            <Link to="https://cal.com/voltagent/demo" className="nre-btn nre-btn--dark">
              Book a demo
            </Link>
            <Link to="/pricing/" className="nre-btn nre-btn--outline-mint">
              View pricing
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* CTA band                                                            */
/* ------------------------------------------------------------------ */

function CtaBand() {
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
    heading: "Resources",
    links: [
      ["Getting Started", "/docs/quick-start/"],
      ["Blog", "/blog/"],
      ["Changelog", "https://github.com/voltagent/voltagent/blob/main/CHANGELOG.md"],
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

function Footer() {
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

/* ------------------------------------------------------------------ */

export function NreLanding() {
  return (
    <div className="nre">
      <NreNav />
      {/* the hero spans the viewport like the nav; the sheet below is capped */}
      <Hero />
      <div className="nre-page">
        <Platform />
        <Manifesto />
        <Problem />
        <AgentsToolkit />
        <Testimonials />
        <Supervisor />
        <Workflows />
        <Rag />
        <Integrations />
        <UseCases />
        <Sponsors />
        <Community />
        <CtaBand />
        <Footer />
      </div>
    </div>
  );
}
