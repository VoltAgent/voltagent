/* Copy and numbers for the pricing page. The page in PricingPage.tsx only lays them out. */

export const CONSOLE_URL = "https://console.voltagent.dev";
export const GITHUB_URL = "https://github.com/voltagent/voltagent/";
export const ENTERPRISE_FORM_URL = "https://forms.gle/nmXKC7RbYhouBs2A6";

export const PRICING_META = {
  title: "VoltOps LLM Observability Pricing",
  description:
    "Simple, transparent pricing for VoltOps LLM Observability platform. VoltAgent Core Framework is free and open source. Monitor and scale your AI applications with confidence.",
};

export const PRICING_HERO = {
  headline: "VoltOps Pricing",
  lead: "VoltAgent Core Framework is free and open source. VoltOps observability platform pricing below.",
};

/* The two halves of the platform, shown beside the headline. */
export const PLATFORM_PRODUCTS = [
  {
    name: "VoltAgent Core Framework",
    tags: ["Open Source"],
    features: ["Memory", "RAG", "Guardrails", "Tools", "MCP", "Voice", "Workflow"],
    description: "Open-source TypeScript framework for building AI agents. Free forever.",
    action: { label: "GitHub", href: GITHUB_URL, kind: "github" },
  },
  {
    name: "VoltOps Console",
    tags: ["Cloud", "Self-Hosted"],
    features: ["Observability", "Automation", "Deployment", "Evals", "Guardrails", "Prompts"],
    description:
      "Automate, debug, and deploy your agents with the VoltOps console. See pricing plans below.",
    action: { label: "Get Started", href: CONSOLE_URL, kind: "console" },
  },
] as const;

export type PlanFeature = string | { text: string; hasPayAsYouScale?: boolean; subtext?: string };

export type PricingTier = {
  name: string;
  price: string;
  period?: string;
  description: string;
  trial?: string;
  note?: string;
  /** Replaces the "INCLUDES:" label above the feature list. */
  includesFrom?: string;
  features: PlanFeature[];
  buttonText: string;
  href: string;
  /** The recommended plan: black cell, green button. */
  popular: boolean;
  /** Runs the full width of the grid on desktop. */
  wide?: boolean;
};

export const PRICING_TIERS: PricingTier[] = [
  {
    name: "Developer Plan",
    price: "$0",
    period: "/month",
    description: "Perfect for getting started",
    note: "No credit card required",
    features: [
      "1 seat",
      "1 prompt",
      "1 project",
      "250 traces/month",
      "7 days data retention",
      "100 actions",
      "100 triggers",
      "Random tunnel URL",
      "RAG: 1 knowledge base · 2 documents/knowledge base",
      "Uploads: 1 file/batch · max 100 MB each",
      "RAG requests: 10/min",
    ],
    buttonText: "Get Started",
    href: CONSOLE_URL,
    popular: false,
  },
  {
    name: "Core",
    price: "$50",
    period: "/month",
    description: "Perfect for small teams and production",
    trial: "14-day free trial",
    features: [
      "Up to 3 seats",
      "Unlimited prompts & agents",
      "Included runtime: 43,200 min",
      { text: "50,000 traces/month", hasPayAsYouScale: true },
      "90 days retention",
      { text: "5,000 Actions/month.", subtext: "Extra usage billed at $5 per 1,000." },
      { text: "5,000 Triggers/month.", subtext: "Extra usage billed at $5 per 1,000." },
      "5,000 Evals/month",
      "Persistent tunnel URLs",
      "RAG: 50 knowledge bases · 10 documents/knowledge base",
      "Uploads: 10 files/batch · max 100 MB each",
      "RAG requests: 100/min",
    ],
    buttonText: "Get Started",
    href: CONSOLE_URL,
    popular: true,
  },
  {
    name: "Pro",
    price: "$250",
    period: "/month",
    description: "Ideal for larger teams with advanced needs",
    trial: "14-day free trial",
    includesFrom: "Everything in Core, plus:",
    features: [
      "Up to 20 seats",
      "Included runtime: 129,600 min",
      { text: "250,000 traces/month", hasPayAsYouScale: true },
      { text: "20,000 Actions/month.", subtext: "Extra usage billed at $5 per 1,000." },
      { text: "20,000 Triggers/month.", subtext: "Extra usage billed at $5 per 1,000." },
      "20,000 Evals/month",
      "Deployment basic auth",
      "SSO Integration",
      "Priority Support",
      { text: "RAG: Unlimited knowledge bases", subtext: "20 documents/knowledge base" },
      "Uploads: 20 files/batch · max 100 MB each",
      "RAG requests: 1,000/min",
    ],
    buttonText: "Get Started",
    href: CONSOLE_URL,
    popular: false,
  },
  {
    name: "Enterprise",
    price: "Custom",
    description: "For large-scale deployments",
    features: [
      "Dedicated account manager",
      "Self-hosted deployment",
      "Unlimited tracing",
      "Custom MSA",
      "Slack Priority Support",
      "Feature prioritization",
    ],
    buttonText: "Contact us",
    href: ENTERPRISE_FORM_URL,
    popular: false,
    wide: true,
  },
];

export type ComparisonValue = boolean | string;

export type ComparisonRow = {
  name: string;
  developer: ComparisonValue;
  core: ComparisonValue;
  pro: ComparisonValue;
  enterprise: ComparisonValue;
};

export const COMPARISON_PLANS = [
  { key: "developer", label: "Developer" },
  { key: "core", label: "Core" },
  { key: "pro", label: "Pro" },
  { key: "enterprise", label: "Enterprise" },
] as const;

export const COMPARISON_FEATURES: Array<{ category: string; features: ComparisonRow[] }> = [
  {
    category: "Usage & Limits",
    features: [
      {
        name: "Seats",
        developer: "1",
        core: "Up to 3",
        pro: "Up to 20",
        enterprise: "Unlimited",
      },
      {
        name: "Prompts & Agents",
        developer: "1 each",
        core: "Unlimited",
        pro: "Unlimited",
        enterprise: "Unlimited",
      },
      {
        name: "Monthly Traces",
        developer: "250",
        core: "50,000",
        pro: "250,000",
        enterprise: "Unlimited",
      },
      {
        name: "Resumable Streams (Concurrent)",
        developer: "1",
        core: "100",
        pro: "1,000",
        enterprise: "Custom",
      },
      {
        name: "Data Retention",
        developer: "7 days",
        core: "90 days",
        pro: "90 days",
        enterprise: "Unlimited",
      },
      {
        name: "Evals/month",
        developer: "-",
        core: "5,000",
        pro: "20,000",
        enterprise: "Unlimited",
      },
      {
        name: "Included Runtime",
        developer: "-",
        core: "43,200 min",
        pro: "129,600 min",
        enterprise: "Unlimited",
      },
    ],
  },
  {
    category: "Automation",
    features: [
      {
        name: "Actions/month",
        developer: "100",
        core: "5,000",
        pro: "20,000",
        enterprise: "Unlimited",
      },
      {
        name: "Triggers/month",
        developer: "100",
        core: "5,000",
        pro: "20,000",
        enterprise: "Unlimited",
      },
    ],
  },
  {
    category: "Deployment",
    features: [
      {
        name: "Tunnel URLs",
        developer: "Random",
        core: "Persistent",
        pro: "Persistent",
        enterprise: "Persistent",
      },
      { name: "Basic Auth", developer: false, core: false, pro: true, enterprise: true },
      { name: "Self-hosted", developer: false, core: false, pro: false, enterprise: true },
    ],
  },
  {
    category: "RAG",
    features: [
      {
        name: "Knowledge Bases",
        developer: "1 knowledge base",
        core: "50 knowledge bases",
        pro: "Unlimited knowledge bases",
        enterprise: "Unlimited",
      },
      { name: "Documents/KB", developer: "2", core: "10", pro: "20", enterprise: "Unlimited" },
      {
        name: "Files per Upload",
        developer: "1 file/batch",
        core: "10 files/batch",
        pro: "20 files/batch",
        enterprise: "Unlimited",
      },
      {
        name: "Max File Size",
        developer: "100 MB",
        core: "100 MB",
        pro: "100 MB",
        enterprise: "Unlimited",
      },
      {
        name: "Requests/min",
        developer: "10",
        core: "100",
        pro: "1,000",
        enterprise: "Unlimited",
      },
    ],
  },
  {
    category: "Support & Enterprise",
    features: [
      { name: "SSO Integration", developer: false, core: false, pro: true, enterprise: true },
      { name: "Priority Support", developer: false, core: false, pro: true, enterprise: true },
      {
        name: "Dedicated Account Manager",
        developer: false,
        core: false,
        pro: false,
        enterprise: true,
      },
      { name: "Custom MSA", developer: false, core: false, pro: false, enterprise: true },
      {
        name: "Slack Priority Support",
        developer: false,
        core: false,
        pro: false,
        enterprise: true,
      },
      {
        name: "Feature Prioritization",
        developer: false,
        core: false,
        pro: false,
        enterprise: true,
      },
    ],
  },
];

export const PRICING_FAQ_HEAD = {
  title: "Frequently Asked Questions",
  sub: "Everything you need to know about VoltOps LLM Observability",
};

export const PRICING_FAQ = [
  {
    question: "What's the difference between VoltAgent Core Framework and VoltOps?",
    answer:
      "VoltAgent Core Framework is our free and open-source TypeScript framework for building AI agents. VoltOps is the paid console for observability, automation, deployment, and evals. Available as cloud or self-hosted.",
  },
  {
    question: "Do you offer a free trial?",
    answer:
      "Yes! Both Core ($50/month) and Pro ($250/month) plans include a 14-day free trial. You can explore all features without any commitment. The Developer plan is always free with limited usage, perfect for personal projects and experimentation.",
  },
  {
    question: "What counts as a trace in VoltOps?",
    answer:
      "A trace represents a single execution flow through your AI agent or application. This includes LLM calls, tool usage, function calls, and any nested operations that occur during a single request or conversation turn. Each user interaction that triggers your AI system typically generates one trace.",
  },
  {
    question: "What happens when I exceed my trace limit?",
    answer:
      "Core plan includes 50,000 traces/month and Pro plan includes 250,000 traces/month. If you exceed these limits, you'll be charged $10 for every additional 5,000 traces. You can set up billing alerts in your dashboard to monitor usage and avoid unexpected charges.",
  },
  {
    question: "Where is my data stored and is it secure?",
    answer:
      "For our cloud offering, VoltOps data is securely stored in SOC 2 compliant data centers with encryption at rest and in transit. For Enterprise customers, we offer self-hosted options where all data remains in your own infrastructure and never leaves your environment.",
  },
  {
    question: "Can I self-host VoltOps?",
    answer:
      "Yes! VoltOps Enterprise plan includes self-hosted deployment options. You can run VoltOps entirely within your own infrastructure, ensuring your sensitive AI application data never leaves your environment while still getting full monitoring capabilities.",
  },
  {
    question: "Will you train on the data that I send to VoltOps?",
    answer:
      "No, absolutely not. VoltOps never uses your data to train models or for any other purpose beyond providing you with monitoring and analytics. Your AI application data is strictly used only for observability features and remains completely private to your organization.",
  },
];
