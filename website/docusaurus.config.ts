import type * as Preset from "@docusaurus/preset-classic";
import type { Config } from "@docusaurus/types";
import "dotenv/config";

const config: Config = {
  title: "VoltAgent",
  tagline: "Open Source TypeScript AI Agent Framework",
  favicon: "img/favicon.ico",
  staticDirectories: ["static"],
  customFields: {
    apiURL: process.env.API_URL || "http://localhost:3001",
    appURL: process.env.APP_URL || "http://localhost:3001",
  },

  // Set the production url of your site here
  url: "https://voltagent.dev",
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: "/",
  trailingSlash: true,
  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: "VoltAgent", // Usually your GitHub org/user name.
  projectName: "VoltAgent", // Usually your repo name.

  onBrokenLinks: "throw",
  onBrokenMarkdownLinks: "warn",

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },
  markdown: {
    mermaid: true,
  },
  themes: ["@docusaurus/theme-mermaid"],

  presets: [
    [
      "classic",
      {
        docs: {
          routeBasePath: "docs",
          breadcrumbs: false,
          sidebarCollapsed: false,
          sidebarPath: "./sidebars.ts",
        },
        blog: false,
        theme: {
          customCss: [
            "./src/css/custom.css",
            "./src/css/navbar.css",
            "./src/css/layout.css",
            "./src/css/variables.css",
            "./src/css/font.css",
            "./src/css/docs-theme.css",
            "./src/css/mermaid-theme.css",
          ],
        },
        gtag: {
          trackingID: "G-V4GFZ8WQ7D",
          anonymizeIP: true,
        },
      } satisfies Preset.Options,
    ],
  ],
  plugins: [
    async function tailwindcss() {
      return {
        name: "docusaurus-tailwindcss",
        configurePostCss(postcssOptions) {
          postcssOptions.plugins = [
            require("postcss-import"),
            require("tailwindcss"),
            require("autoprefixer"),
          ];
          return postcssOptions;
        },
      };
    },
    // VoltAgent Observability Platform - Separate docs instance
    [
      "@docusaurus/plugin-content-docs",
      {
        id: "observability",
        path: "observability",
        routeBasePath: "observability-docs",
        sidebarPath: "./sidebarsObservability.ts",
        breadcrumbs: false,
        sidebarCollapsed: false,
      },
    ],
    // Evaluation docs
    [
      "@docusaurus/plugin-content-docs",
      {
        id: "evaluation",
        path: "evaluation-docs",
        routeBasePath: "evaluation-docs",
        sidebarPath: "./sidebarsEvaluation.ts",
        breadcrumbs: false,
        sidebarCollapsed: false,
      },
    ],
    // Prompt Engineering docs
    [
      "@docusaurus/plugin-content-docs",
      {
        id: "prompt-engineering",
        path: "prompt-engineering-docs",
        routeBasePath: "prompt-engineering-docs",
        sidebarPath: "./sidebarsPromptEngineering.ts",
        breadcrumbs: false,
        sidebarCollapsed: false,
      },
    ],
    // Deployment docs
    [
      "@docusaurus/plugin-content-docs",
      {
        id: "deployment-standalone",
        path: "deployment-docs",
        routeBasePath: "deployment-docs",
        sidebarPath: "./sidebarsDeployment.ts",
        breadcrumbs: false,
        sidebarCollapsed: false,
      },
    ],
    // Actions & Triggers docs
    [
      "@docusaurus/plugin-content-docs",
      {
        id: "actions-triggers",
        path: "actions-triggers-docs",
        routeBasePath: "actions-triggers-docs",
        sidebarPath: "./sidebarsActionsTriggers.ts",
        breadcrumbs: false,
        sidebarCollapsed: false,
      },
    ],
    // Models docs
    [
      "@docusaurus/plugin-content-docs",
      {
        id: "models",
        path: "models-docs",
        routeBasePath: "models-docs",
        sidebarPath: "./sidebarsModels.ts",
        breadcrumbs: false,
        sidebarCollapsed: false,
      },
    ],
    // VoltAgent Recipes & Guides - Separate docs instance
    [
      "@docusaurus/plugin-content-docs",
      {
        id: "recipes",
        path: "recipes",
        routeBasePath: "recipes-and-guides",
        sidebarPath: "./sidebarsRecipes.ts",
        breadcrumbs: false,
        sidebarCollapsed: false,
      },
    ],
    "./plugins/fetch-tweets.js",
    "./plugins/clarity/index.js",
    "./plugins/ahrefs/index.js",
    [
      "@docusaurus/plugin-client-redirects",
      {
        redirects: [
          {
            to: "/ai-agent-marketplace/",
            from: "/marketplace/",
          },
          {
            to: "/about/",
            from: "/manifesto/",
          },
          // Redirect old voltops-llm-observability-docs to new observability-docs
          {
            to: "/observability-docs/",
            from: "/voltops-llm-observability-docs/",
          },
          // Redirect old docs/deployment paths to deployment-docs
          {
            to: "/deployment-docs/",
            from: "/docs/deployment/overview/",
          },
          {
            to: "/deployment-docs/voltops",
            from: "/docs/deployment/voltops/",
          },
          {
            to: "/deployment-docs/cloudflare-workers",
            from: "/docs/deployment/cloudflare-workers/",
          },
          {
            to: "/deployment-docs/netlify-functions",
            from: "/docs/deployment/netlify-functions/",
          },
          {
            to: "/deployment-docs/local-tunnel",
            from: "/docs/deployment/local-tunnel/",
          },
          // Redirect old docs/triggers paths to automations-docs/triggers
          {
            to: "/actions-triggers-docs/triggers/overview",
            from: "/docs/triggers/overview/",
          },
          {
            to: "/actions-triggers-docs/triggers/usage",
            from: "/docs/triggers/usage/",
          },
          {
            to: "/actions-triggers-docs/triggers/airtable",
            from: "/docs/triggers/airtable/",
          },
          {
            to: "/actions-triggers-docs/triggers/github",
            from: "/docs/triggers/github/",
          },
          {
            to: "/actions-triggers-docs/triggers/gmail",
            from: "/docs/triggers/gmail/",
          },
          {
            to: "/actions-triggers-docs/triggers/google-calendar",
            from: "/docs/triggers/google-calendar/",
          },
          {
            to: "/actions-triggers-docs/triggers/google-drive",
            from: "/docs/triggers/google-drive/",
          },
          {
            to: "/actions-triggers-docs/triggers/slack",
            from: "/docs/triggers/slack/",
          },
          {
            to: "/actions-triggers-docs/triggers/cron",
            from: "/docs/triggers/cron/",
          },
          // Redirect old triggers-docs paths to automations-docs/triggers
          {
            to: "/actions-triggers-docs/triggers/overview",
            from: "/triggers-docs/",
          },
          {
            to: "/actions-triggers-docs/triggers/usage",
            from: "/triggers-docs/usage/",
          },
          {
            to: "/actions-triggers-docs/triggers/airtable",
            from: "/triggers-docs/airtable/",
          },
          {
            to: "/actions-triggers-docs/triggers/github",
            from: "/triggers-docs/github/",
          },
          {
            to: "/actions-triggers-docs/triggers/gmail",
            from: "/triggers-docs/gmail/",
          },
          {
            to: "/actions-triggers-docs/triggers/google-calendar",
            from: "/triggers-docs/google-calendar/",
          },
          {
            to: "/actions-triggers-docs/triggers/google-drive",
            from: "/triggers-docs/google-drive/",
          },
          {
            to: "/actions-triggers-docs/triggers/slack",
            from: "/triggers-docs/slack/",
          },
          {
            to: "/actions-triggers-docs/triggers/cron",
            from: "/triggers-docs/cron/",
          },
          // Redirect old docs/actions paths to automations-docs/actions
          {
            to: "/actions-triggers-docs/actions/overview",
            from: "/docs/actions/overview/",
          },
          {
            to: "/actions-triggers-docs/actions/airtable",
            from: "/docs/actions/airtable/",
          },
          {
            to: "/actions-triggers-docs/actions/slack",
            from: "/docs/actions/slack/",
          },
          {
            to: "/actions-triggers-docs/actions/discord",
            from: "/docs/actions/discord/",
          },
          {
            to: "/actions-triggers-docs/actions/gmail",
            from: "/docs/actions/gmail/",
          },
          {
            to: "/actions-triggers-docs/actions/google-calendar",
            from: "/docs/actions/google-calendar/",
          },
          {
            to: "/actions-triggers-docs/actions/google-drive",
            from: "/docs/actions/google-drive/",
          },
          {
            to: "/actions-triggers-docs/actions/postgres",
            from: "/docs/actions/postgres/",
          },
          // Redirect old actions-docs paths to automations-docs/actions
          {
            to: "/actions-triggers-docs/actions/overview",
            from: "/actions-docs/",
          },
          {
            to: "/actions-triggers-docs/actions/airtable",
            from: "/actions-docs/airtable/",
          },
          {
            to: "/actions-triggers-docs/actions/slack",
            from: "/actions-docs/slack/",
          },
          {
            to: "/actions-triggers-docs/actions/discord",
            from: "/actions-docs/discord/",
          },
          {
            to: "/actions-triggers-docs/actions/gmail",
            from: "/actions-docs/gmail/",
          },
          {
            to: "/actions-triggers-docs/actions/google-calendar",
            from: "/actions-docs/google-calendar/",
          },
          {
            to: "/actions-triggers-docs/actions/google-drive",
            from: "/actions-docs/google-drive/",
          },
          {
            to: "/actions-triggers-docs/actions/postgres",
            from: "/actions-docs/postgres/",
          },
          // Redirect old automations-docs paths to actions-triggers-docs
          {
            to: "/actions-triggers-docs/",
            from: "/automations-docs/",
          },
          // Redirect old docs/evals paths to evaluation-docs
          {
            to: "/evaluation-docs/",
            from: "/docs/evals/overview/",
          },
          {
            to: "/evaluation-docs/offline-evaluations",
            from: "/docs/evals/offline-evaluations/",
          },
          {
            to: "/evaluation-docs/live-evaluations",
            from: "/docs/evals/live-evaluations/",
          },
          {
            to: "/evaluation-docs/datasets",
            from: "/docs/evals/datasets/",
          },
          {
            to: "/evaluation-docs/experiments",
            from: "/docs/evals/experiments/",
          },
          {
            to: "/evaluation-docs/prebuilt-scorers",
            from: "/docs/evals/prebuilt-scorers/",
          },
          {
            to: "/evaluation-docs/building-custom-scorers",
            from: "/docs/evals/building-custom-scorers/",
          },
          {
            to: "/evaluation-docs/cli-reference",
            from: "/docs/evals/cli-reference/",
          },
          {
            to: "/evaluation-docs/using-with-viteval",
            from: "/docs/evals/using-with-viteval/",
          },
          // Redirect old docs-observability paths to observability-docs
          {
            to: "/observability-docs/",
            from: "/docs-observability/vercel-ai/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/voltagent-framework",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/js-ts-sdk/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/python-sdk/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/openai-sdk/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/langchain/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/llamaindex/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/autogen/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/semantic-kernel/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/pydantic-ai/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/spring-ai/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/agno/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/crewai/",
          },
          {
            to: "/observability-docs/",
            from: "/docs-observability/rest-api/",
          },
          {
            to: "/docs/rag/overview/",
            from: "/docs/agents/retriever/",
          },
          {
            to: "/customers/",
            from: "/showcase/",
          },
          {
            to: "/customers/content-pipeline/",
            from: "/showcase/4-agent-ai-team-blog-research/",
          },
          {
            to: "/customers/devpotenciados/",
            from: "/showcase/inventory-query-agent/",
          },
          {
            to: "/customers/",
            from: "/showcase/999-dev-ai-teammate/",
          },
          {
            to: "/recipes-and-guides/",
            from: "/recipes/",
          },
          {
            to: "/recipes-and-guides/slack-agent/",
            from: "/recipes/slack-agent/",
          },
          {
            to: "/docs/getting-started/providers-models/",
            from: "/docs/providers/overview/",
          },
          {
            to: "/docs/getting-started/providers-models/",
            from: "/docs/providers/anthropic-ai/",
          },
          {
            to: "/docs/getting-started/providers-models/",
            from: "/docs/providers/google-ai/",
          },
          {
            to: "/docs/getting-started/providers-models/",
            from: "/docs/providers/groq-ai/",
          },
          {
            to: "/docs/getting-started/providers-models/",
            from: "/docs/providers/vercel-ai/",
          },
          {
            to: "/docs/getting-started/providers-models/",
            from: "/docs/providers/xsai/",
          },
          {
            to: "/docs/getting-started/providers-models/",
            from: "/docs/providers/contributing/",
          },
          // Redirect old getting-started file paths to explicit slugs
          {
            to: "/docs/quick-start/",
            from: "/docs/getting-started/quick-start/",
          },
          {
            to: "/docs/manual-setup/",
            from: "/docs/getting-started/manual-setup/",
          },
          {
            to: "/docs/overview/",
            from: "/docs/getting-started/overview/",
          },
          {
            to: "/docs/ai-assistants/",
            from: "/docs/getting-started/ai-assistants/",
          },
          {
            to: "/docs/agents/voltagent-instance/",
            from: "/docs/getting-started/voltagent-instance/",
          },
          {
            to: "/models-docs/",
            from: "/docs/models/",
          },
          {
            to: "/models-docs/providers/overview",
            from: "/docs/models/providers/",
          },
          // Redirect old /examples/ paths to /recipes-and-guides/
          {
            to: "/recipes-and-guides/",
            from: "/examples/",
          },
          {
            to: "/recipes-and-guides/recipe-generator/",
            from: "/examples/agents/recipe-generator/",
          },
          {
            to: "/recipes-and-guides/research-assistant/",
            from: "/examples/agents/research-assistant/",
          },
          {
            to: "/recipes-and-guides/whatsapp-ai-agent/",
            from: "/examples/agents/whatsapp-ai-agent/",
          },
          {
            to: "/recipes-and-guides/ai-instagram-ad-agent/",
            from: "/examples/agents/ai-instagram-ad-agent/",
          },
          {
            to: "/recipes-and-guides/youtube-blog-agent/",
            from: "/examples/agents/youtube-blog-agent/",
          },
          {
            to: "/recipes-and-guides/chatgpt-app/",
            from: "/examples/agents/chatgpt-app/",
          },
          {
            to: "/docs/ai-assistants/",
            from: "/docs/getting-started/mcp-docs-server/",
          },
          {
            to: "/docs/ai-assistants/",
            from: "/docs/skills/",
          },
        ],
      },
    ],
    [
      "./plugins/docusaurus-plugin-content-blog",
      {
        id: "blog",
        routeBasePath: "blog",
        path: "./blog",
        postsPerPage: 1000,
        showReadingTime: true,
        editUrl: "https://github.com/voltagent/voltagent/tree/main/website/",
        feedOptions: {
          type: "all",
          title: "VoltAgent Blog",
          description: "The latest posts from the VoltAgent Blog",
          limit: 5000,
        },
      },
    ],

    "./plugins/gurubase/index.js",
    [
      "./plugins/docusaurus-plugin-content-mcp",
      {
        id: "mcp",
        routeBasePath: "mcp",
        path: "./src/components/mcp-list/data",
      },
    ],
    [
      "./plugins/docusaurus-plugin-content-customers",
      {
        id: "customers",
        contentPath: "src/components/customers",
      },
    ],
    [
      "./plugins/docusaurus-plugin-content-usecases",
      {
        id: "usecases",
        contentPath: "src/components/usecases",
      },
    ],
    // Examples plugin disabled - examples are now in /recipes-and-guides/
    // [
    //   "./plugins/docusaurus-plugin-content-examples",
    //   {
    //     id: "examples",
    //     contentPath: "examples",
    //   },
    // ],
  ],
  themeConfig: {
    image: "img/social4.png",
    colorMode: {
      disableSwitch: true,
      defaultMode: "dark",
      respectPrefersColorScheme: false,
    },
    navbar: {
      title: "VoltAgent",
      style: "dark",
      items: [
        {
          to: "/about",
          label: "About us",
          position: "left",
        },
        {
          to: "/docs",
          label: "Documentation",
          position: "left",
        },
        {
          to: "/models-docs",
          label: "Models",
          position: "left",
        },
        {
          to: "/observability-docs",
          label: "Observability",
          position: "left",
        },
        {
          to: "/showcase",
          label: "Showcase",
          position: "left",
        },
        {
          to: "/customers",
          label: "Customers",
          position: "left",
        },
        {
          to: "/blog",
          label: "Blog",
          position: "left",
        },
        {
          to: "/mcp",
          label: "MCP",
          position: "left",
        },
        {
          to: "/pricing",
          label: "Pricing",
          position: "left",
        },
      ],
    },
    footer: {
      copyright: " ",
    },
    algolia: {
      appId: "C1TWP51DBB",
      apiKey: "80f0ff7c295210b58b46e0623e09654c",
      indexName: "web",
      contextualSearch: true,
      searchParameters: {
        attributesToHighlight: ["hierarchy.lvl0", "hierarchy"],
      },
    },

    // Mermaid diagrams follow the DESIGN.md flow-diagram language. These values
    // feed mermaid's layout and base styles; src/css/mermaid-theme.css finishes
    // the drawing (stone cell, square nodes, anchor and lit nodes).
    mermaid: {
      theme: { light: "base", dark: "base" },
      options: {
        fontFamily: '"Host Grotesk", "Inter", system-ui, sans-serif',
        flowchart: {
          curve: "step",
          htmlLabels: true,
          nodeSpacing: 36,
          rankSpacing: 48,
          padding: 14,
        },
        sequence: {
          mirrorActors: false,
          // narrow columns keep a wide diagram close to its design size
          width: 116,
          height: 48,
          actorMargin: 24,
          messageMargin: 36,
          boxMargin: 8,
          noteMargin: 10,
        },
        themeVariables: {
          fontFamily: '"Host Grotesk", "Inter", system-ui, sans-serif',
          fontSize: "14px",
          background: "#d7d6d3",
          primaryColor: "#efeeea",
          primaryTextColor: "#0d110f",
          primaryBorderColor: "#a9a8a5",
          secondaryColor: "#d7d6d3",
          secondaryTextColor: "#0d110f",
          secondaryBorderColor: "#a9a8a5",
          tertiaryColor: "#d7d6d3",
          tertiaryTextColor: "#515351",
          tertiaryBorderColor: "#a9a8a5",
          lineColor: "#0d110f",
          textColor: "#0d110f",
          mainBkg: "#efeeea",
          nodeBorder: "#a9a8a5",
          clusterBkg: "#d7d6d3",
          clusterBorder: "#a9a8a5",
          titleColor: "#515351",
          edgeLabelBackground: "#d7d6d3",
          actorBkg: "#efeeea",
          actorBorder: "#a9a8a5",
          actorTextColor: "#0d110f",
          actorLineColor: "#a9a8a5",
          signalColor: "#0d110f",
          signalTextColor: "#0d110f",
          labelBoxBkgColor: "#000000",
          labelBoxBorderColor: "#000000",
          labelTextColor: "#ffffff",
          loopTextColor: "#515351",
          noteBkgColor: "#efeeea",
          noteBorderColor: "#a9a8a5",
          noteTextColor: "#0d110f",
          activationBkgColor: "#0aeb9d",
          activationBorderColor: "#0d110f",
          sequenceNumberColor: "#ffffff",
        },
      },
    },

    prism: {
      darkTheme: {
        plain: {
          color: "#f0f6fc",
          backgroundColor: "#010409",
        },
        styles: [
          {
            types: ["comment", "prolog", "doctype", "cdata"],
            style: {
              color: "#8b949e",
              fontStyle: "italic",
            },
          },
          {
            types: ["punctuation"],
            style: {
              color: "#f0f6fc",
            },
          },
          {
            types: ["property", "constant", "symbol"],
            style: {
              color: "#79c0ff",
            },
          },
          {
            types: ["tag", "deleted"],
            style: {
              color: "#7ee787",
            },
          },
          {
            types: ["boolean", "number"],
            style: {
              color: "#79c0ff",
            },
          },
          {
            types: ["string", "char", "inserted"],
            style: {
              color: "#a5d6ff",
            },
          },
          {
            types: ["selector", "attr-name", "builtin"],
            style: {
              color: "#7ee787",
            },
          },
          {
            types: ["operator", "entity", "url"],
            style: {
              color: "#ff7b72",
            },
          },
          {
            types: ["atrule", "attr-value", "keyword"],
            style: {
              color: "#ff7b72",
            },
          },
          {
            types: ["function", "class-name"],
            style: {
              color: "#d2a8ff",
            },
          },
          {
            types: ["regex", "important", "variable"],
            style: {
              color: "#79c0ff",
            },
          },
        ],
      },

      additionalLanguages: ["diff", "diff-ts", "diff-yml", "bash"],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
