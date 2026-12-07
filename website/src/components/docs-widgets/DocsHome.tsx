import Link from "@docusaurus/Link";
import {
  BookOpenIcon,
  CodeBracketIcon,
  ListBulletIcon,
  RocketLaunchIcon,
  Squares2X2Icon,
} from "@heroicons/react/24/outline";
// @ts-expect-error - Docusaurus theme component
import CodeBlock from "@theme/CodeBlock";
import { FeatureShowcase } from "../feature-showcase";

const codeExample = `import { VoltAgent, Agent } from "@voltagent/core";
import { honoServer } from "@voltagent/server-hono";
import { openai } from "@ai-sdk/openai";

const agent = new Agent({
  name: "my-voltagent-app",
  instructions: "A helpful assistant that answers questions",
  model: openai("gpt-4o-mini"),
});

new VoltAgent({
  agents: { agent },
  server: honoServer(),
});`;

const coreFeatures = ["Memory", "RAG", "Guardrails", "Tools", "MCP", "Voice", "Workflow"];

const quickLinks = [
  {
    title: "Quick Start",
    description: "Get up and running with VoltAgent in minutes.",
    href: "/docs/quick-start/",
    icon: RocketLaunchIcon,
  },

  {
    title: "Recipes & Guides",
    description: "Ready-to-use patterns and best practices.",
    href: "/recipes-and-guides/",
    icon: BookOpenIcon,
  },

  {
    title: "5 Steps Tutorial",
    description: "Learn the fundamentals with hands-on examples.",
    href: "/tutorial/introduction/",
    icon: ListBulletIcon,
  },
];

export default function DocsHome() {
  return (
    <div className="docs-home nd-home">
      {/* Hero: dark version of the DESIGN.md section head */}
      <div className="nd-home__hero">
        <p className="nd-home__kicker">Documentation</p>
        <h1 className="nd-home__title">
          Build · Observe · Automate · Ship
          <br />
          AI Agents
        </h1>
        <p className="nd-home__lead">
          AI Agent Engineering Platform for <span>development</span>, <span>observability</span>,{" "}
          <span>evaluation</span>, and <span>deployment</span> in one place.
        </p>
      </div>

      {/* VoltAgent Core Section */}
      <section className="nd-home__section">
        <div className="nd-home__head">
          <CodeBracketIcon className="nd-home__icon" strokeWidth={1.2} />
          <h2 className="nd-home__name">Core</h2>
          <span className="nd-home__tag">Open Source TypeScript Framework</span>
        </div>
        <p className="docs-home-description nd-home__desc">
          Everything you need to build production-ready AI agents in TypeScript.
        </p>

        {/* Feature Badges */}
        <div className="nd-home__chips">
          {coreFeatures.map((feature) => (
            <span key={feature} className="nd-home__chip">
              {feature}
            </span>
          ))}
          <span className="nd-home__chip nd-home__chip--more">and more...</span>
        </div>

        {/* Code Block */}
        <CodeBlock language="typescript">{codeExample}</CodeBlock>
      </section>

      <div className="nd-home__links">
        {quickLinks.map((link) => (
          <Link key={link.title} to={link.href} className="nd-home__link">
            <link.icon className="nd-home__icon" strokeWidth={1.2} />
            <span className="nd-home__link-title">{link.title}</span>
            <span className="nd-home__link-desc">{link.description}</span>
          </Link>
        ))}
      </div>

      {/* VoltOps Console Section */}
      <section className="nd-home__section">
        <div className="nd-home__head">
          <Squares2X2Icon className="nd-home__icon" strokeWidth={1.2} />
          <h2 className="nd-home__name">VoltOps Console</h2>
          <span className="nd-home__tag">Cloud / Self-Hosted Platform</span>
        </div>
        <p className="docs-home-description nd-home__desc">
          Enterprise-grade platform to take AI agents from development to production.
        </p>
        {/* Feature Showcase - Full Width */}
        <div className="nd-home__showcase">
          <FeatureShowcase />
        </div>
        {/*   <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {voltOpsFeatures.map((feature) => (
            <Link to={feature.href} className="no-underline hover:no-underline">
              <div
                key={feature.title}
                className="group p-5 cursor-pointer rounded-lg border border-solid border-zinc-800 hover:border-zinc-700 transition-all duration-200"
              >
                <div className="flex items-center gap-2 mb-2">
                  <feature.icon className="w-5 h-5 text-[#00d992]" />
                  <span className=" text-white">{feature.title}</span>
                </div>

                <p className="text-sm text-zinc-400 mb-4 leading-relaxed">{feature.description}</p>
                <span className="inline-flex items-center gap-1 text-zinc-400 group-hover:text-white text-sm transition-all">
                  Learn more <ArrowRightIcon className="w-3 h-3" />
                </span>
              </div>
            </Link>
          ))}
        </div> */}
      </section>
    </div>
  );
}
