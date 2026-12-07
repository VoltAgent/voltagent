import Link from "@docusaurus/Link";
import CodeBlock from "@theme/CodeBlock";
import Layout from "@theme/Layout";
import type React from "react";
import { Footer, NreHeadAssets, NreShell } from "./Chrome";
import { PixelPulse } from "./PixelPulse";
import "./launch-week.css";

/*
 * Launch Week #2 in the DESIGN.md system: the black hero card beside the grey
 * bolt, one split row per day, then the page's own closing call. Same copy,
 * links and media as the previous page.
 */

type Day = {
  date: string;
  title: string;
  description: string;
  detailsLink: string;
  media: React.ReactNode;
};

const SUPERVISOR_CODE = `const supervisor = new Agent({
  name: "Workout Supervisor",
  subAgents: [exerciseAgent, workoutBuilder],
  hooks: {
    onHandoffComplete: async ({ agent, result, bail, context }) => {
      // Workout Builder produces final JSON - no processing needed
      if (agent.name === "Workout Builder") {
        context.logger?.info("Final output received, bailing");
        bail(); // Skip supervisor, return directly to user
      }
      // Default: continue to supervisor for processing
    },
  },
});`;

const Shot = ({ src, alt }: { src: string; alt: string }) => (
  <img src={src} alt={alt} loading="lazy" />
);

const DAYS: Day[] = [
  {
    date: "Day 1 | November 5, 2025",
    title: "Triggers - Event Driven Agent Automation",
    description:
      "Automate your AI agents with external events and schedules. Connect to Slack, Gmail, Airtable, GitHub, and cron schedules with full observability in VoltOps.",
    detailsLink: "https://voltagent.dev/actions-triggers-docs/triggers/usage/",
    media: (
      <Shot
        src="https://cdn.voltagent.dev/console/trigger/trigger-img.png"
        alt="Triggers Feature Preview"
      />
    ),
  },
  {
    date: "Day 2 | November 6, 2025",
    title: "Evals - Test and Monitor Your AI Agents",
    description:
      "Run offline evaluations against test datasets and monitor live agent performance with customizable scorers. Catch regressions before they ship with integrated VoltOps telemetry.",
    detailsLink: "https://voltagent.dev/evaluation-docs/",
    media: (
      <Shot
        src="https://cdn.voltagent.dev/website/showcase/evals.png"
        alt="Evals Feature Preview"
      />
    ),
  },
  {
    date: "Day 3 | November 7, 2025",
    title: "Sub-Agent Early Termination - Bail for Better Control",
    description:
      "Give your sub-agents the power to bail early when they encounter issues or complete their tasks. Improve agent reliability and prevent wasted tokens with graceful early termination.",
    detailsLink: "https://voltagent.dev/docs/agents/sub-agents/#early-termination-bail",
    media: (
      <div className="nre-codepanel">
        <div className="nre-codepanel__bar">
          <span>supervisor-agent.ts</span>
          <span>TypeScript</span>
        </div>
        <div className="nre-codepanel__body nre-codeblock">
          <CodeBlock language="typescript">{SUPERVISOR_CODE}</CodeBlock>
        </div>
      </div>
    ),
  },
  {
    date: "Day 4 | November 8, 2025",
    title: "VoltAgent Tunnels - Share Your Local Agent Instantly",
    description:
      "Expose your local VoltAgent server over HTTPS with a single command. Perfect for teammate reviews, webhook debugging, and mobile testing. No extra setup required.",
    detailsLink: "https://voltagent.dev/deployment-docs/local-tunnel/",
    media: (
      <Shot
        src="https://cdn.voltagent.dev/website/showcase/voltagent-tunnel.png"
        alt="VoltAgent Tunnels Feature Preview"
      />
    ),
  },
  {
    date: "Day 5 | November 9, 2025",
    title: "Servers: Connect and Manage Your Deployed Agents",
    description:
      "Register your deployed VoltAgent URLs in VoltOps to power Triggers and Evals. Instantly switch between environments from the navbar and test live agents in the playground.",
    detailsLink: "https://console.voltagent.dev/agent-servers",
    media: (
      <Shot
        src="https://cdn.voltagent.dev/website/showcase/voltagent-servers.png"
        alt="VoltAgent Servers Feature Preview"
      />
    ),
  },
];

export function LaunchWeekPage() {
  return (
    <>
      <NreHeadAssets />
      <Layout
        title="Launch Week"
        description="5 days of exciting new features and improvements to VoltAgent"
      >
        <main className="flex-1">
          <NreShell>
            <section className="nre-hero">
              <div className="nre-hero__inner nre-lw-hero">
                <div className="nre-hero-card">
                  <p className="nre-label nre-hero-card__kicker">November 5-9, 2025</p>
                  <h1 className="nre-display-lg">Launch Week #2</h1>
                  <hr className="nre-hero-card__rule" />
                  <p className="nre-body-lg nre-inverse-muted">
                    5 days of new features to transform how you build and monitor AI agents.
                  </p>
                </div>
                <div className="nre-lw-hero__art">
                  <PixelPulse className="nre-lw-hero__canvas" />
                </div>
              </div>
            </section>

            <div className="nre-page">
              <section>
                <div className="nre-bar nre-bar--first">
                  <p className="nre-kicker">5 days, 5 launches</p>
                </div>
                {DAYS.map((day, i) => (
                  <div key={day.date} className={`nre-frow${i % 2 === 1 ? " nre-frow--flip" : ""}`}>
                    <div className="nre-frow__text">
                      <span className="nre-frow__index">{String(i + 1).padStart(2, "0")}</span>
                      <p className="nre-label nre-muted nre-lw__date">{day.date}</p>
                      <h2 className="nre-heading-lg">{day.title}</h2>
                      <div className="nre-frow__body">
                        <p className="nre-body-lg nre-muted">{day.description}</p>
                        <Link
                          to={day.detailsLink}
                          className="nre-btn nre-btn--dark nre-btn--sm nre-lw__details"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                    <div className="nre-frow__shot nre-lw__media">{day.media}</div>
                  </div>
                ))}
              </section>

              <section className="nre-split nre-lw-close">
                <div className="nre-cell">
                  <h2 className="nre-heading-lg">Ready to Get Started?</h2>
                </div>
                <div className="nre-cell">
                  <p className="nre-body-lg nre-muted">
                    Join developers building the future of AI agents
                  </p>
                  <div className="nre-btn-row">
                    <Link
                      to="https://voltagent.dev/docs/"
                      className="nre-btn nre-btn--primary"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Documentation
                    </Link>
                  </div>
                </div>
              </section>

              <Footer />
            </div>
          </NreShell>
        </main>
      </Layout>
    </>
  );
}
