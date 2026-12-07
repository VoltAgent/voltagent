import {
  ArrowPathIcon,
  ArrowTrendingUpIcon,
  BoltIcon,
  BookOpenIcon,
  BugAntIcon,
  ChartBarIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentCheckIcon,
  CodeBracketSquareIcon,
  CpuChipIcon,
  CreditCardIcon,
  DocumentMagnifyingGlassIcon,
  ExclamationTriangleIcon,
  GlobeAltIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  QuestionMarkCircleIcon,
  ServerStackIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserCircleIcon,
  UserGroupIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";
import type React from "react";

type IconType = React.ComponentType<React.SVGProps<SVGSVGElement>>;

export interface NodeConfig {
  id: string;
  label: string;
  icon: IconType;
  description: string;
}

export interface UseCaseAnimationConfig {
  centerNode: {
    label: string;
    icon: IconType;
  };
  /** Fallback nodes, drawn when the page data carries no topics and systems. */
  nodes: NodeConfig[];
}

// Use case configurations
export const useCaseConfigs: Record<string, UseCaseAnimationConfig> = {
  "ai-research-assistant": {
    centerNode: {
      label: "Research Agent",
      icon: MagnifyingGlassIcon,
    },
    nodes: [
      {
        id: "query",
        label: "Research Query",
        icon: DocumentMagnifyingGlassIcon,
        description: "User research questions and topics",
      },
      {
        id: "papers",
        label: "Academic Papers",
        icon: BookOpenIcon,
        description: "Scientific publications and journals",
      },
      {
        id: "web",
        label: "Web Search",
        icon: GlobeAltIcon,
        description: "Internet data and websites",
      },
      {
        id: "patents",
        label: "Patent DB",
        icon: ShieldCheckIcon,
        description: "Patent databases and IP records",
      },
      {
        id: "market",
        label: "Market Data",
        icon: ChartBarIcon,
        description: "Market research and analytics",
      },
      {
        id: "report",
        label: "Research Report",
        icon: ClipboardDocumentCheckIcon,
        description: "Comprehensive analysis output",
      },
    ],
  },

  "customer-support-agent": {
    centerNode: {
      label: "Support Agent",
      icon: ChatBubbleLeftRightIcon,
    },
    nodes: [], // Nodes come from JSON now
  },

  "code-review-assistant": {
    centerNode: {
      label: "Review Agent",
      icon: CodeBracketSquareIcon,
    },
    nodes: [
      {
        id: "pr",
        label: "Pull Request",
        icon: ArrowPathIcon,
        description: "Code changes for review",
      },
      {
        id: "ast",
        label: "AST Analysis",
        icon: CpuChipIcon,
        description: "Abstract syntax tree parsing",
      },
      {
        id: "security",
        label: "Security Scan",
        icon: ShieldCheckIcon,
        description: "Vulnerability detection",
      },
      {
        id: "style",
        label: "Style Check",
        icon: PencilSquareIcon,
        description: "Code formatting and standards",
      },
      {
        id: "performance",
        label: "Performance",
        icon: ArrowTrendingUpIcon,
        description: "Performance optimization",
      },
      {
        id: "comments",
        label: "Review Comments",
        icon: ChatBubbleLeftRightIcon,
        description: "Feedback and suggestions",
      },
    ],
  },

  "sales-lead-qualification": {
    centerNode: {
      label: "Lead Agent",
      icon: UserGroupIcon,
    },
    nodes: [
      {
        id: "lead",
        label: "Lead Data",
        icon: UserCircleIcon,
        description: "Prospect information",
      },
      {
        id: "enrichment",
        label: "Data Enrichment",
        icon: SparklesIcon,
        description: "Enhanced lead profiles",
      },
      {
        id: "scoring",
        label: "Lead Scoring",
        icon: ChartBarIcon,
        description: "Qualification metrics",
      },
      {
        id: "crm",
        label: "CRM Update",
        icon: ServerStackIcon,
        description: "Salesforce/HubSpot sync",
      },
      {
        id: "routing",
        label: "SDR Routing",
        icon: ArrowPathIcon,
        description: "Sales team assignment",
      },
      {
        id: "outreach",
        label: "Personalized Outreach",
        icon: ChatBubbleLeftRightIcon,
        description: "Customized messaging",
      },
    ],
  },

  // Default configuration for other use cases
  default: {
    centerNode: {
      label: "VoltAgent",
      icon: SparklesIcon,
    },
    nodes: [
      {
        id: "website",
        label: "Website",
        icon: GlobeAltIcon,
        description: "Web interface interactions",
      },
      {
        id: "feature",
        label: "Feature Request",
        icon: SparklesIcon,
        description: "New feature submissions",
      },
      {
        id: "billing",
        label: "Billing",
        icon: CreditCardIcon,
        description: "Payment and subscription",
      },
      {
        id: "account",
        label: "Account Question",
        icon: QuestionMarkCircleIcon,
        description: "Account related queries",
      },
      {
        id: "bug",
        label: "Bug",
        icon: BugAntIcon,
        description: "Issue reports and fixes",
      },
      {
        id: "technical",
        label: "Technical Guidance",
        icon: WrenchScrewdriverIcon,
        description: "Technical support and help",
      },
    ],
  },
};

// Get configuration for a specific use case
export const getUseCaseConfig = (slug: string): UseCaseAnimationConfig =>
  useCaseConfigs[slug] || useCaseConfigs.default;

// Icons for the topics and systems that usecases.json lists in each hero
const TOPIC_ICONS: Record<string, IconType> = {
  // Business topics
  Recruiting: UserGroupIcon,
  Onboarding: ClipboardDocumentCheckIcon,
  "Employee Support": ChatBubbleLeftRightIcon,
  Billing: CreditCardIcon,
  "Account Questions": QuestionMarkCircleIcon,
  "Bug Reports": BugAntIcon,
  "Lead Qualification": UserCircleIcon,
  "Sales Research": BookOpenIcon,
  Outreach: BoltIcon,
  Invoicing: CreditCardIcon,
  Expenses: CreditCardIcon,
  Reporting: BookOpenIcon,
  "Code Review": BugAntIcon,
  "CI/CD": BoltIcon,
  "On-Call Support": ExclamationTriangleIcon,
  Campaigns: BoltIcon,
  Content: BookOpenIcon,
  Analytics: BookOpenIcon,
  Contracts: BookOpenIcon,
  Compliance: ExclamationTriangleIcon,
  "Legal Review": BookOpenIcon,
  Claims: CreditCardIcon,
  Underwriting: BookOpenIcon,
  "Policy Management": BookOpenIcon,
  Maintenance: BoltIcon,
  Monitoring: ExclamationTriangleIcon,
  Safety: ExclamationTriangleIcon,
  Tutoring: BookOpenIcon,
  Advising: UserCircleIcon,
  Administration: BookOpenIcon,
  Permits: BookOpenIcon,
  "Public Information": QuestionMarkCircleIcon,
  Benefits: CreditCardIcon,
  "API Docs": BookOpenIcon,
  Changelogs: BookOpenIcon,
  Tutorials: BookOpenIcon,
  // System capabilities
  "Knowledge Base": BookOpenIcon,
  "CRM System": UserCircleIcon,
  Escalation: ExclamationTriangleIcon,
  HRIS: UserCircleIcon,
  "Policy Engine": ExclamationTriangleIcon,
  "Enrichment APIs": BoltIcon,
  "ERP/Accounting": CreditCardIcon,
  Repos: BookOpenIcon,
  "Issue Tracker": BugAntIcon,
  "Observability Stack": ExclamationTriangleIcon,
  "CRM/CDP": UserCircleIcon,
  "Analytics Tools": BookOpenIcon,
  "Content APIs": BookOpenIcon,
  "Doc Systems": BookOpenIcon,
  "Claims System": CreditCardIcon,
  CRM: UserCircleIcon,
  IoT: BoltIcon,
  ERP: CreditCardIcon,
  LMS: BookOpenIcon,
  SIS: BookOpenIcon,
  "Case Management": BookOpenIcon,
  "Build System": BoltIcon,
};

export const topicIcon = (label: string, fallback: IconType): IconType =>
  TOPIC_ICONS[label] || fallback;
