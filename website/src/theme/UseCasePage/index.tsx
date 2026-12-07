import Head from "@docusaurus/Head";
import Link from "@docusaurus/Link";
import {
  BoltIcon,
  CheckCircleIcon,
  KeyIcon,
  PlusIcon,
  ServerStackIcon,
  ShieldCheckIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { CtaBand, Footer, NreHeadAssets, NreShell } from "@site/src/components/nre-landing/Chrome";
import { SectionHead } from "@site/src/components/nre-landing/SectionHead";
import "@site/src/components/nre-landing/usecase.css";
import { resolveUseCaseIcon } from "@site/src/components/nre-landing/usecaseIcons";
import { UseCaseAnimation } from "@site/src/components/usecase-animation";
import { UseCaseSupervisorFlow } from "@site/src/components/usecase-supervisor-flow";
import Layout from "@theme/Layout";

/*
 * Use case page in the DESIGN.md system. One template renders every entry of
 * usecases.json: the black hero card beside the topic diagram, capabilities
 * and features, the supervisor diagram on stone, the four steps, agent ideas,
 * the security and start cells, then the closing band and footer shared with
 * the home page.
 */

type UseCase = {
  id: number;
  slug: string;
  title: string;
  category: string;
  icon: string;
  hero: {
    headline: string;
    subtext: string;
    primaryCTA: string;
    primaryCTALink: string;
    secondaryCTA: string;
    secondaryCTALink: string;
    heroTag?: string;
    businessTopics?: string[];
    systemCapabilities?: string[];
  };
  painPoints: string[];
  solutions: string[];
  features: Array<{
    title: string;
    description: string;
    icon: string;
  }>;
  exampleAgents?: Array<{
    name: string;
    description: string;
  }>;
  capabilities?: string[];
  howItWorks?: Array<{
    step: number;
    title: string;
    description: string;
  }>;
  supervisorFlow?: {
    enabled: boolean;
    title: string;
    subtitle: string;
    agents: Array<{
      id: string;
      label: string;
      sublabel: string;
      icon: string;
    }>;
    tools: Array<{
      id: string;
      label: string;
      sublabel: string;
      icon: string;
    }>;
  };
};

interface UseCasePageProps {
  useCase: UseCase;
}

// Default steps for how it works section
const defaultHowItWorks = [
  {
    step: 1,
    title: "Build with VoltAgent",
    description: "Program your agent logic and workflows in TypeScript.",
  },
  {
    step: 2,
    title: "Connect data & tools",
    description:
      "Integrate APIs, databases, vector DBs (Chroma, Pinecone, Qdrant), and external systems.",
  },
  {
    step: 3,
    title: "Add memory & RAG",
    description: "Index your knowledge and enable retrieval + long-term context.",
  },
  {
    step: 4,
    title: "Observe in VoltOps",
    description: "Trace decisions, tool calls, tokens, and performance; refine safely.",
  },
];

const SECURITY_BADGES = [
  { label: "GDPR Ready", Icon: ShieldCheckIcon },
  { label: "SSO/SAML", Icon: KeyIcon },
  { label: "RBAC", Icon: UserGroupIcon },
  { label: "Self-Hosted", Icon: ServerStackIcon },
];

const pad = (n: number) => String(n).padStart(2, "0");

const capitalizeAbbreviations = (text: string) =>
  text
    .replace(/\bhr\b/gi, "HR")
    .replace(/\bit\b/gi, "IT")
    .replace(/\bai\b/gi, "AI")
    .replace(/\bapi\b/gi, "API")
    .replace(/\bcrm\b/gi, "CRM")
    .replace(/\berp\b/gi, "ERP")
    .replace(/\bseo\b/gi, "SEO")
    .replace(/\bpr\b/gi, "PR")
    .replace(/\bqa\b/gi, "QA")
    .replace(/\bui\b/gi, "UI")
    .replace(/\bux\b/gi, "UX");

/** "HR Agent" reads "HR agent", "Sales Teams" reads "sales agents". */
function agentPhrase(title: string) {
  const lower = title.toLowerCase();
  if (lower.includes("agent") || lower.includes("assistant")) return capitalizeAbbreviations(lower);
  if (lower.includes("teams")) return capitalizeAbbreviations(lower.replace("teams", "agents"));
  return capitalizeAbbreviations(`${lower} agents`);
}

/** Second line of the supervisor node: "Customer Support Agent" reads "Customer Support System". */
const systemName = (title: string) => `${title.replace(/\s+(agents?|teams?)$/i, "")} System`;

function Hero({ useCase }: { useCase: UseCase }) {
  const { hero } = useCase;
  return (
    <section className="nre-hero">
      <div className="nre-hero__inner nre-uc-hero">
        <div className="nre-hero-card">
          <p className="nre-label nre-hero-card__kicker">{hero.heroTag || "AI Agent Solution"}</p>
          <h1 className="nre-display-lg">{hero.headline}</h1>
          <hr className="nre-hero-card__rule" />
          <p className="nre-body-lg nre-inverse-muted nre-hero-card__lead">{hero.subtext}</p>
          <div className="nre-btn-row">
            <Link
              href={hero.primaryCTALink}
              className="nre-btn nre-btn--primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              {hero.primaryCTA}
            </Link>
            <Link
              href={hero.secondaryCTALink}
              className="nre-btn nre-btn--outline-inverse"
              target="_blank"
              rel="noopener noreferrer"
            >
              {hero.secondaryCTA}
            </Link>
          </div>
        </div>
        <div className="nre-hero__right nre-uc-hero__right">
          <UseCaseAnimation
            slug={useCase.slug}
            businessTopics={hero.businessTopics}
            systemCapabilities={hero.systemCapabilities}
          />
        </div>
      </div>
    </section>
  );
}

function Capabilities({ useCase }: { useCase: UseCase }) {
  const capabilities = useCase.capabilities ?? [];
  return (
    <section className="nre-section nre-uc-first">
      <SectionHead
        kicker="Capabilities"
        title={`What your ${agentPhrase(useCase.title)} can do`}
        sub="Design AI agents that match your workflows with VoltAgent"
      />
      <div className={`nre-uc-caps${capabilities.length ? "" : " nre-uc-caps--solo"}`}>
        {capabilities.length > 0 && (
          <ol className="nre-uc-list">
            {capabilities.map((capability, i) => (
              <li key={capability} className="nre-uc-list__row">
                <span className="nre-uc-index">{pad(i + 1)}</span>
                <span className="nre-body-lg">{capability}</span>
              </li>
            ))}
          </ol>
        )}
        <div className="nre-pgrid nre-uc-features">
          {useCase.features.map((feature) => {
            const Icon = resolveUseCaseIcon(feature.icon, ServerStackIcon);
            return (
              <div key={feature.title} className="nre-pgrid__cell">
                <Icon className="nre-icon-line" strokeWidth={1} aria-hidden="true" />
                <h3 className="nre-heading-sm">{feature.title}</h3>
                <p className="nre-body-md nre-muted">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SupervisorFlow({ useCase }: { useCase: UseCase }) {
  const flow = useCase.supervisorFlow;
  if (!flow?.enabled) return null;
  return (
    <section className="nre-section">
      <SectionHead kicker="Supervisor flow" title={flow.title} sub={flow.subtitle} />
      <div className="nre-uc-stone">
        <UseCaseSupervisorFlow
          system={systemName(useCase.title)}
          agents={flow.agents}
          tools={flow.tools}
        />
      </div>
    </section>
  );
}

function HowItWorks({ useCase }: { useCase: UseCase }) {
  const steps = useCase.howItWorks || defaultHowItWorks;
  return (
    <section className="nre-section">
      <div className="nre-bar">
        <p className="nre-kicker">How it works</p>
      </div>
      <ol className="nre-cards nre-uc-steps">
        {steps.map((step) => (
          <li key={step.step} className="nre-card">
            <span className="nre-frow__index">{pad(step.step)}</span>
            <h3 className="nre-heading-sm">{step.title}</h3>
            <p className="nre-body-md nre-muted">{step.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function AgentIdeas({ useCase }: { useCase: UseCase }) {
  const agents = useCase.exampleAgents ?? [];
  if (!agents.length) return null;
  return (
    <section className="nre-section">
      <SectionHead
        kicker="Examples"
        title="AI Agent Ideas You Can Build"
        sub="Here are examples of agents you can design with VoltAgent, tailored to your workflows and stack."
      />
      <div className="nre-pgrid nre-uc-ideas">
        {agents.map((agent, i) => (
          <div key={agent.name} className="nre-pgrid__cell">
            <span className="nre-uc-index">{pad(i + 1)}</span>
            <h3 className="nre-heading-sm">{agent.name}</h3>
            <p className="nre-body-md nre-muted">{agent.description}</p>
          </div>
        ))}
        <Link to="/tutorial/introduction" className="nre-pgrid__cell nre-uc-more">
          <PlusIcon className="nre-icon-line" strokeWidth={1} aria-hidden="true" />
          <h3 className="nre-heading-sm">Build Custom Agents</h3>
          <p className="nre-body-md nre-muted">
            Create specialized AI agents tailored to your unique workflows
          </p>
        </Link>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="nre-uc-closing">
      <div className="nre-bar">
        <p className="nre-kicker">Enterprise</p>
      </div>
      <div className="nre-split">
        <div className="nre-cell">
          <span className="nre-icon-circle">
            <ShieldCheckIcon strokeWidth={1} aria-hidden="true" />
          </span>
          <h2 className="nre-heading-lg">Enterprise-Ready Security</h2>
          <ul className="nre-uc-badges">
            {SECURITY_BADGES.map(({ label, Icon }) => (
              <li key={label}>
                <Icon strokeWidth={1.2} aria-hidden="true" />
                <span className="nre-label">{label}</span>
              </li>
            ))}
          </ul>
          <p className="nre-body-lg nre-muted nre-uc-closing__body">
            Your data stays in your control with self-hosting and enterprise compliance.
          </p>
        </div>
        <div className="nre-cell">
          <span className="nre-icon-circle">
            <BoltIcon strokeWidth={1} aria-hidden="true" />
          </span>
          <h2 className="nre-heading-lg">Ready to Ship Real Agents?</h2>
          <p className="nre-body-lg nre-muted nre-uc-closing__lead">
            Join hundreds of teams building production AI agents with VoltAgent
          </p>
          <div className="nre-uc-closing__foot">
            <Link
              href="/docs/quick-start/"
              className="nre-btn nre-btn--dark"
              target="_blank"
              rel="noopener noreferrer"
            >
              Get Started
            </Link>
            <span className="nre-label nre-muted nre-uc-closing__note">
              <CheckCircleIcon strokeWidth={1.2} aria-hidden="true" />5 min setup
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function UseCasePage({ useCase }: UseCasePageProps): JSX.Element {
  if (!useCase) {
    return (
      <>
        <Head>
          <title>Use Case Not Found - VoltAgent</title>
          <meta name="description" content="The requested use case could not be found." />
        </Head>
        <NreHeadAssets />
        <Layout>
          <main className="flex-1">
            <NreShell>
              <div className="nre-page">
                <div className="nre-cell nre-uc-missing">
                  <h1 className="nre-heading-lg">Use Case Not Found</h1>
                  <Link to="/" className="nre-btn nre-btn--dark">
                    Back to Home
                  </Link>
                </div>
                <Footer />
              </div>
            </NreShell>
          </main>
        </Layout>
      </>
    );
  }

  // SEO metadata
  const seoTitle = `${useCase.title} - VoltAgent Use Case`;
  const seoDescription = useCase.hero.subtext;

  return (
    <>
      <Head>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={seoTitle} />
        <meta name="twitter:description" content={seoDescription} />
      </Head>
      <NreHeadAssets />
      <Layout>
        <main className="flex-1">
          <NreShell>
            <Hero useCase={useCase} />
            <div className="nre-page">
              <Capabilities useCase={useCase} />
              <SupervisorFlow useCase={useCase} />
              <HowItWorks useCase={useCase} />
              <AgentIdeas useCase={useCase} />
              <Closing />
              <CtaBand />
              <Footer />
            </div>
          </NreShell>
        </main>
      </Layout>
    </>
  );
}
