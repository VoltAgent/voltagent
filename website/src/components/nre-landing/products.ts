import {
  ArrowPathIcon,
  ChartBarIcon,
  ChatBubbleBottomCenterTextIcon,
  CircleStackIcon,
  CloudArrowUpIcon,
  ComputerDesktopIcon,
} from "@heroicons/react/24/outline";
import type React from "react";

/* Copy and assets for the VoltOps product pages. One entry drives one page. */

export type ProductFeature = { title: string; description: string; image: string };
export type ProductFaq = { question: string; answer: string };

export type Product = {
  /** Route of the page; also how the pages link to each other. */
  to: string;
  /** Short name and line used in the nav and in the "more products" row. */
  name: string;
  summary: string;
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  /** Label above the headline. */
  label: string;
  headline: string;
  lead: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
  hero: { src: string; alt: string };
  features: ProductFeature[];
  faq?: ProductFaq[];
  meta: { title: string; description: string };
};

const CDN = "https://cdn.voltagent.dev/website";
const CONSOLE = "https://console.voltagent.dev";

export const PRODUCTS = {
  observability: {
    to: "/voltops-llm-observability/",
    name: "Observability",
    summary: "Monitor LLM calls and agent behavior",
    Icon: ComputerDesktopIcon,
    label: "VoltOps Observability",
    headline: "Real-time LLM Observability for AI Agents",
    lead: "Catch AI agent failures before they reach production. Get full visibility into every step, from input to output.",
    primary: { label: "Try live demo", href: "https://console.voltagent.dev/demo" },
    secondary: { label: "View documentation", href: "/observability-docs/" },
    hero: { src: `${CDN}/observability/dashboard.png`, alt: "VoltOps Observability Dashboard" },
    features: [
      {
        title: "Visual Agent Execution",
        description:
          "Visualize your agent's execution as an interactive flow diagram. Instantly spot bottlenecks, failed steps, and unexpected behaviors.",
        image: `${CDN}/observability/framework.png`,
      },
      {
        title: "Alerts & Notifications",
        description:
          "Get notified when things break. Set up alerts for latency, errors, and token usage. Receive notifications via Slack, email, or webhooks.",
        image: `${CDN}/observability/alerts.png`,
      },
      {
        title: "Detailed Tracing & Logs",
        description:
          "Trace every LLM call, tool execution, and agent interaction. Replay sessions, inspect payloads, and find the root cause fast.",
        image: `${CDN}/observability/logs.png`,
      },
    ],
    meta: {
      title: "VoltOps LLM Observability - Monitor & Debug AI Agents",
      description:
        "Real-time LLM observability for AI agents. Monitor, debug, and optimize your AI agents from any framework with VoltOps.",
    },
  },
  actionsTriggers: {
    to: "/voltops/actions-triggers",
    name: "Actions & Triggers",
    summary: "Triggers and actions for workflows",
    Icon: ArrowPathIcon,
    label: "VoltOps Actions & Triggers",
    headline: "Automate Your AI Agent Workflows",
    lead: "Build event-driven automation for your agents. Define triggers, create actions, and let your workflows run on autopilot.",
    primary: { label: "Get started", href: CONSOLE },
    secondary: { label: "View documentation", href: "/actions-triggers-docs/" },
    hero: {
      src: `${CDN}/triggers-actions/hero.png`,
      alt: "VoltOps Actions & Triggers Dashboard",
    },
    features: [
      {
        title: "Built-in Actions",
        description:
          "Let your agent take action. Pre-built integrations with Airtable, Discord, Gmail that work as agent tools out of the box.",
        image: `${CDN}/triggers-actions/actions.png`,
      },
      {
        title: "Event-Driven Triggers",
        description:
          "Wake up your agents when it matters. Listen for Slack messages, Gmail emails, GitHub webhooks, Airtable updates, and more. All with managed authentication.",
        image: `${CDN}/triggers-actions/target.png`,
      },
      {
        title: "Automation Analytics",
        description:
          "Track every trigger and action. See success rates, execution counts, failure rates, and response times. Know exactly what your automations are doing.",
        image: `${CDN}/triggers-actions/dashboard.png`,
      },
    ],
    meta: {
      title: "VoltOps Actions & Triggers - Automate AI Agent Workflows",
      description:
        "Automate your AI agent workflows with powerful triggers and actions. Build event-driven pipelines and complex automation without code.",
    },
  },
  evals: {
    to: "/voltops/evals",
    name: "Evals",
    summary: "Evaluate and improve your agents",
    Icon: ChartBarIcon,
    label: "VoltOps Evals",
    headline: "Test Your Agents Before They Break in Production",
    lead: "Run the same test suite every time you change a prompt or model. Catch regressions in CI, not from users.",
    primary: { label: "Get started", href: CONSOLE },
    secondary: { label: "View documentation", href: "/evaluation-docs/" },
    hero: { src: `${CDN}/evals/hero.png`, alt: "VoltOps Evals Dashboard" },
    features: [
      {
        title: "Evaluation Datasets",
        description:
          "Define inputs and expected outputs once. Run them against any agent version, any time.",
        image: `${CDN}/evals/dataset.png`,
      },
      {
        title: "Experiment Queue",
        description:
          "Queue test cases, run them in parallel. Apply multiple scorers and track SLA compliance. See which ones fail and why.",
        image: `${CDN}/evals/queque.png`,
      },
      {
        title: "Result Annotations",
        description:
          "See exactly why a test passed or failed. Compare scores across runs to track improvements.",
        image: `${CDN}/evals/annontations.png`,
      },
    ],
    meta: {
      title: "VoltOps Evals - Measure & Improve AI Agent Performance",
      description:
        "Evaluate your AI agents with standardized tests. Run offline evaluations, detect regressions, and monitor production quality with VoltOps Evals.",
    },
  },
  promptManagement: {
    to: "/voltops/prompt-management",
    name: "Prompt Management",
    summary: "Manage and version your prompts",
    Icon: ChatBubbleBottomCenterTextIcon,
    label: "VoltOps Prompt Management",
    headline: "Edit Prompts Without Deploying Code",
    lead: "Store prompts in the cloud, version every change, and promote to production with one click. No redeploy needed.",
    primary: { label: "Get started", href: CONSOLE },
    secondary: { label: "View documentation", href: "/prompt-engineering-docs/" },
    hero: { src: `${CDN}/prompts/hero-1.png`, alt: "VoltOps Prompt Management Dashboard" },
    features: [
      {
        title: "Version History & Environment Labels",
        description:
          "Every edit creates a new version. Compare diffs, roll back instantly, and promote to staging or production with one click.",
        image: `${CDN}/prompts/version-1.png`,
      },
      {
        title: "Import & Export",
        description:
          "Export prompts as JSON for backup or migration. Import them into another project or share with your team.",
        image: `${CDN}/prompts/import-1.png`,
      },
      {
        title: "Usage Analytics",
        description:
          "See which prompts are called, how often, and what they cost. Track performance per version and trace individual requests.",
        image: `${CDN}/evals/annontations.png`,
      },
    ],
    meta: {
      title: "VoltOps Prompt Management - Version & Deploy AI Prompts",
      description:
        "Manage AI prompts with version control, environment labels, and usage analytics. Edit prompts without deploying code with VoltOps Prompt Management.",
    },
  },
  deployment: {
    to: "/voltops/deployment/",
    name: "Deployment",
    summary: "Deploy AI agents to production",
    Icon: CloudArrowUpIcon,
    label: "VoltOps Deploy",
    headline: "Deploy AI Agents to Production in Minutes",
    lead: "Ship your agents with custom domains, automatic SSL, authentication, and real-time monitoring. No infrastructure headaches.",
    primary: { label: "Start deploying", href: CONSOLE },
    secondary: {
      label: "View documentation",
      href: "https://voltagent.dev/deployment-docs/voltops/",
    },
    hero: { src: `${CDN}/deployment/hero.png`, alt: "VoltOps Deployment Dashboard" },
    features: [
      {
        title: "Real-time Logs",
        description:
          "Monitor build progress and application logs in real-time. Debug issues, track agent activity, and analyze performance directly from your dashboard.",
        image: `${CDN}/deployment/logs.png`,
      },
      {
        title: "Custom Domain & SSL",
        description:
          "Connect your own domain with CNAME configuration. Automatic SSL certificate provisioning and renewal included at no extra cost.",
        image: `${CDN}/deployment/domain.png`,
      },
      {
        title: "Basic Authentication",
        description:
          "Password-protect your deployments with HTTP Basic Auth. Control access to your agents and ensure only authorized users can interact with them.",
        image: `${CDN}/deployment/security.png`,
      },
    ],
    faq: [
      {
        question: "Can I only deploy AI agents built with VoltAgent?",
        answer:
          "Yes, VoltOps Deployment is specifically designed for AI agents built with the VoltAgent framework. This tight integration allows us to provide optimized performance, seamless observability, and deep monitoring capabilities that wouldn't be possible with generic deployment platforms.",
      },
      {
        question: "How is VoltOps Deployment different from VoltAgent?",
        answer:
          "VoltAgent is the open-source TypeScript framework for building AI agents and agent workflows. VoltOps Deployment is the managed service for running those agents at scale in production.",
      },
      {
        question: "How is VoltOps Deployment different from self-hosting?",
        answer:
          "VoltOps Deployment handles infrastructure management, SSL certificates, scaling, and monitoring automatically. If you prefer full control, VoltOps also offers a self-hosted version for LLM observability that you can run on your own infrastructure. VoltOps Deployment is ideal for teams who want to focus on building agents rather than managing infrastructure.",
      },
    ],
    meta: {
      title: "VoltOps Deploy - Deploy AI Agents to Production",
      description:
        "Deploy your AI agents to production in minutes with VoltOps. Custom domains, automatic SSL, authentication, and real-time monitoring included.",
    },
  },
  rag: {
    to: "/voltops/rag",
    name: "RAG",
    summary: "Retrieval Augmented Generation",
    Icon: CircleStackIcon,
    label: "VoltOps RAG",
    headline: "Give Your Agent a Knowledge Base",
    lead: "Upload docs, connect your agent, and start querying. No vector database setup required.",
    primary: { label: "Get started", href: CONSOLE },
    secondary: { label: "View documentation", href: "/docs/" },
    hero: { src: `${CDN}/rag/hero.png`, alt: "VoltOps RAG Dashboard" },
    features: [
      {
        title: "Upload Your Docs",
        description:
          "Drop your files and start querying. Supports PDF, DOCX, DOC, PPTX, PPT, XLSX, XLS, CSV, HTML, HTM, XML, MD, MDX, TXT, JSON, VTT, and PROPERTIES. You can also sync from Notion or crawl websites.",
        image: `${CDN}/rag/create.png`,
      },
      {
        title: "One Line to Add RAG",
        description:
          "Set retriever on your agent for automatic context injection, or add retriever.tool to let the LLM decide when to search. Both options work with a single line of code.",
        image: `${CDN}/rag/usage.png`,
      },
      {
        title: "Automatic Chunking",
        description:
          "Documents are automatically chunked and embedded. Configure chunk size and overlap if needed, or use the defaults.",
        image: `${CDN}/rag/create-base.png`,
      },
    ],
    meta: {
      title: "VoltOps RAG - Retrieval Augmented Generation",
      description:
        "Build powerful RAG pipelines with VoltOps. Manage knowledge bases, vector search, and retrieval for your AI agents.",
    },
  },
} satisfies Record<string, Product>;

export const PRODUCT_LIST: Product[] = Object.values(PRODUCTS);
