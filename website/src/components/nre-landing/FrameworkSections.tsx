import {
  ArrowPathIcon,
  ArrowRightIcon,
  CircleStackIcon,
  CpuChipIcon,
  EyeIcon,
  FingerPrintIcon,
  FunnelIcon,
  LightBulbIcon,
  LinkIcon,
  MagnifyingGlassIcon,
  PauseCircleIcon,
  QueueListIcon,
  ShieldCheckIcon,
  Square3Stack3DIcon,
  UserCircleIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { Claude37Logo } from "@site/static/img/logos/claudie";
import {
  CohereLogo,
  PineconeLogo,
  PostgresLogo,
  VoyageLogo,
} from "@site/static/img/logos/integrations";
import { OpenAILogo } from "@site/static/img/logos/openai";
import { SupabaseLogo } from "@site/static/img/logos/supabase";
import CodeBlock from "@theme/CodeBlock";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
  type DiagramEdge,
  type DiagramLayout,
  type DiagramNode,
  type DiagramStep,
  FlowDiagram,
} from "./FlowDiagram";
import { SectionHead } from "./SectionHead";
import {
  API_CODE,
  MEMORY_CODE,
  PROMPT_CODE,
  SUPERVISOR_CODE,
  SUPERVISOR_LINES,
  TOOLS_CODE,
  WORKFLOW_CODE,
} from "./code-samples";

type IconType = React.ComponentType<React.SVGProps<SVGSVGElement>>;

function CodePanel({
  file,
  code,
  highlight,
  centered,
}: {
  file: string;
  code: string;
  highlight?: string;
  /** Center a short snippet in a panel that is taller than the code. */
  centered?: boolean;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);

  // Keep the highlighted block in view when the selection changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the highlighted range changes
  useEffect(() => {
    const body = bodyRef.current;
    const line = body?.querySelector<HTMLElement>(".theme-code-block-highlighted-line");
    if (!body || !line) return;
    const lineTop =
      body.scrollTop + line.getBoundingClientRect().top - body.getBoundingClientRect().top;
    // Keep the import and copy controls visible when the first block is selected.
    body.scrollTo({ top: lineTop < 100 ? 0 : lineTop - 48, behavior: "smooth" });
  }, [highlight]);

  return (
    <div className={`nre-codepanel${centered ? " nre-codepanel--centered" : ""}`}>
      <div className="nre-codepanel__bar">
        <span>{file}</span>
        <span>TypeScript</span>
      </div>
      <div ref={bodyRef} className="nre-codepanel__body nre-codeblock">
        <CodeBlock language="typescript" metastring={highlight ? `{${highlight}}` : undefined}>
          {code}
        </CodeBlock>
      </div>
    </div>
  );
}

function FeatureCards({
  items,
}: { items: Array<{ Icon: IconType; title: string; body: string }> }) {
  return (
    <div className="nre-cards">
      {items.map(({ Icon, title, body }) => (
        <div key={title} className="nre-card">
          <Icon className="nre-icon-line" strokeWidth={1} />
          <h3 className="nre-heading-sm">{title}</h3>
          <p className="nre-body-md nre-muted">{body}</p>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Enterprise-level AI agents                                          */
/* ------------------------------------------------------------------ */

const TOOLKIT = [
  {
    id: "tools",
    title: "Tool calling",
    body: "Call your own functions with validated inputs.",
    file: "tools.ts",
    code: TOOLS_CODE,
  },
  {
    id: "api",
    title: "Unified API",
    body: "Switch model providers without rewriting your agent.",
    file: "providers.ts",
    code: API_CODE,
  },
  {
    id: "prompt",
    title: "Dynamic Prompting",
    body: "Build prompts from the current request and context.",
    file: "prompts.ts",
    code: PROMPT_CODE,
  },
  {
    id: "memory",
    title: "Persistent Memory",
    body: "Keep context across conversations.",
    file: "memory.ts",
    code: MEMORY_CODE,
  },
];

export function AgentsToolkit() {
  const [activeId, setActiveId] = useState(TOOLKIT[0].id);
  const active = TOOLKIT.find((t) => t.id === activeId) ?? TOOLKIT[0];
  return (
    <section className="nre-section">
      <SectionHead
        kicker="Enterprise-level AI agents"
        title="Build agents in TypeScript"
        sub="Connect models, tools, and memory in one framework."
        doc="/docs/agents/overview/"
      />
      <div className="nre-toolkit">
        <div className="nre-options" role="tablist" aria-label="Agent toolkit">
          {TOOLKIT.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={t.id === activeId}
              className={`nre-option${t.id === activeId ? " is-active" : ""}`}
              onClick={() => setActiveId(t.id)}
            >
              <span className="nre-option__index">{String(i + 1).padStart(2, "0")}</span>
              <span className="nre-option__text">
                <span className="nre-heading-sm">{t.title}</span>
                <span className="nre-body-md nre-option__body">{t.body}</span>
              </span>
              <ArrowRightIcon className="nre-option__arrow" strokeWidth={1.2} />
            </button>
          ))}
        </div>
        <CodePanel key={active.id} file={active.file} code={active.code} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Delegate work to specialist agents                                      */
/* ------------------------------------------------------------------ */

const SUPERVISOR_NODES: DiagramNode[] = [
  { id: "team", kind: "group", x: 530, y: 24, w: 230, h: 332, label: "Team" },
  { id: "user", x: 0, y: 162, w: 120, h: 56, label: "User", Icon: UserIcon },
  {
    id: "supervisor",
    kind: "core",
    x: 220,
    y: 150,
    w: 180,
    h: 80,
    label: "Supervisor",
    sub: "Lead agent",
    Icon: CpuChipIcon,
  },
  {
    id: "agentA",
    x: 555,
    y: 68,
    w: 180,
    h: 64,
    label: "Agent A",
    sub: "claude-sonnet-5-5",
    Icon: Claude37Logo,
  },
  {
    id: "agentB",
    x: 555,
    y: 158,
    w: 180,
    h: 64,
    label: "Agent B",
    sub: "gpt-6.2-sol",
    Icon: OpenAILogo,
  },
  {
    id: "agentC",
    x: 555,
    y: 248,
    w: 180,
    h: 64,
    label: "Agent C",
    sub: "Custom LLM",
    Icon: FingerPrintIcon,
  },
  { id: "mem1", x: 80, y: 340, w: 200, h: 50, label: "User-Lead memory", Icon: CircleStackIcon },
  { id: "mem2", x: 320, y: 340, w: 200, h: 50, label: "Lead-Team memory", Icon: CircleStackIcon },
];

const SUPERVISOR_EDGES: DiagramEdge[] = [
  {
    id: "u-s",
    pts: [
      [120, 190],
      [220, 190],
    ],
  },
  {
    id: "s-a",
    pts: [
      [400, 190],
      [478, 190],
      [478, 100],
      [555, 100],
    ],
  },
  {
    id: "s-b",
    pts: [
      [400, 190],
      [555, 190],
    ],
  },
  {
    id: "s-c",
    pts: [
      [400, 190],
      [478, 190],
      [478, 280],
      [555, 280],
    ],
  },
  {
    id: "s-m1",
    pts: [
      [250, 230],
      [250, 340],
    ],
  },
  {
    id: "s-m2",
    pts: [
      [370, 230],
      [370, 340],
    ],
  },
];

const SMALL_SUPERVISOR: DiagramLayout = {
  width: 400,
  height: 330,
  boxes: {
    user: [140, 0, 120, 44],
    supervisor: [110, 78, 180, 64],
    mem1: [0, 176, 188, 44],
    mem2: [212, 176, 188, 44],
    agentA: [0, 274, 124, 48],
    agentB: [138, 274, 124, 48],
    agentC: [276, 274, 124, 48],
  },
  paths: {
    "u-s": [
      [200, 44],
      [200, 78],
    ],
    "s-m1": [
      [148, 142],
      [148, 160],
      [94, 160],
      [94, 176],
    ],
    "s-m2": [
      [252, 142],
      [252, 160],
      [306, 160],
      [306, 176],
    ],
    "s-a": [
      [200, 142],
      [200, 248],
      [62, 248],
      [62, 274],
    ],
    "s-b": [
      [200, 142],
      [200, 274],
    ],
    "s-c": [
      [200, 142],
      [200, 248],
      [338, 248],
      [338, 274],
    ],
  },
};
const SUPERVISOR_STEPS: DiagramStep[] = [
  { dur: 1.1, run: ["u-s"], lit: ["user"] },
  { dur: 0.5, lit: ["supervisor"] },
  { dur: 0.6, run: ["s-m1"], lit: ["supervisor"] },
  { dur: 0.5, lit: ["supervisor", "mem1"] },
  { dur: 0.6, run: ["~s-m1"], lit: ["supervisor", "mem1"] },
  { dur: 1.0, run: ["s-a"], lit: ["supervisor"] },
  { dur: 0.7, lit: ["agentA"] },
  { dur: 1.0, run: ["~s-a"], lit: ["agentA"] },
  { dur: 0.6, run: ["s-m2"], lit: ["supervisor"] },
  { dur: 0.5, lit: ["supervisor", "mem2"] },
  { dur: 0.6, run: ["~s-m2"], lit: ["supervisor", "mem2"] },
  { dur: 0.8, run: ["s-b"], lit: ["supervisor"] },
  { dur: 0.7, lit: ["agentB"] },
  { dur: 0.8, run: ["~s-b"], lit: ["agentB"] },
  { dur: 1.0, run: ["s-c"], lit: ["supervisor"] },
  { dur: 0.7, lit: ["agentC"] },
  { dur: 1.0, run: ["~s-c"], lit: ["agentC"] },
  { dur: 0.5, lit: ["supervisor"] },
  { dur: 1.1, run: ["~u-s"], lit: ["supervisor"] },
  { dur: 1.0, lit: ["user"] },
  { dur: 0.6 },
];

const SUPERVISOR_FEATURES = [
  {
    id: "centralized",
    title: "Centralized Coordination",
    body: "The supervisor assigns work and combines the results.",
    lines: SUPERVISOR_LINES.centralized,
  },
  {
    id: "specialized",
    title: "Specialized Agent Roles",
    body: "Give each agent its own instructions, tools, and model.",
    lines: SUPERVISOR_LINES.specialized,
  },
  {
    id: "memory",
    title: "Shared Memory System",
    body: "Share context across steps and conversations.",
    lines: SUPERVISOR_LINES.memory,
  },
  {
    id: "dynamic",
    title: "Dynamic Agent Selection",
    body: "Route each request to the right specialist.",
    lines: SUPERVISOR_LINES.dynamic,
  },
];

export function Supervisor() {
  const [activeId, setActiveId] = useState(SUPERVISOR_FEATURES[0].id);
  const active = SUPERVISOR_FEATURES.find((f) => f.id === activeId) ?? SUPERVISOR_FEATURES[0];
  return (
    <section className="nre-section">
      <SectionHead
        kicker="Intelligent coordination"
        title="Supervisor agent orchestration"
        sub="A supervisor coordinates the team and returns one answer."
        doc="/docs/agents/sub-agents/"
      />
      <div className="nre-band nre-band--bleed">
        <div className="nre-supervisor">
          <div className="nre-supervisor__top">
            <div className="nre-supervisor__diagram">
              <FlowDiagram
                width={760}
                height={414}
                compact={SMALL_SUPERVISOR}
                nodes={SUPERVISOR_NODES}
                edges={SUPERVISOR_EDGES}
                steps={SUPERVISOR_STEPS}
                label="A user request goes to the supervisor agent, which reads shared memory and delegates to agents A, B and C before answering."
              />
            </div>
            <CodePanel file="supervisor.ts" code={SUPERVISOR_CODE} highlight={active.lines} />
          </div>
          <div className="nre-options nre-options--cards" role="tablist" aria-label="Supervisor">
            {SUPERVISOR_FEATURES.map((f, i) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={f.id === activeId}
                className={`nre-option${f.id === activeId ? " is-active" : ""}`}
                onClick={() => setActiveId(f.id)}
                onMouseEnter={() => setActiveId(f.id)}
                onFocus={() => setActiveId(f.id)}
              >
                <span className="nre-option__index">{String(i + 1).padStart(2, "0")}</span>
                <span className="nre-option__text">
                  <span className="nre-heading-sm">{f.title}</span>
                  <span className="nre-body-md nre-option__body">{f.body}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Workflow Chain API                                                  */
/* ------------------------------------------------------------------ */

const WORKFLOW_NODES: DiagramNode[] = [
  { id: "user", x: 0, y: 63, w: 104, h: 44, label: "user", code: true, Icon: UserCircleIcon },
  {
    id: "workflow",
    kind: "core",
    x: 180,
    y: 55,
    w: 170,
    h: 60,
    label: "workflow",
    sub: ".andAll()",
    code: true,
    Icon: ArrowPathIcon,
  },
  {
    id: "content",
    x: 430,
    y: 18,
    w: 170,
    h: 44,
    label: "contentAgent",
    code: true,
    Icon: CpuChipIcon,
  },
  {
    id: "analysis",
    x: 430,
    y: 108,
    w: 170,
    h: 44,
    label: "analysisAgent",
    code: true,
    Icon: CpuChipIcon,
  },
];

const WORKFLOW_EDGES: DiagramEdge[] = [
  {
    id: "u-w",
    pts: [
      [104, 85],
      [180, 85],
    ],
  },
  {
    id: "w-c",
    pts: [
      [350, 85],
      [390, 85],
      [390, 40],
      [430, 40],
    ],
  },
  {
    id: "w-a",
    pts: [
      [350, 85],
      [390, 85],
      [390, 130],
      [430, 130],
    ],
  },
];

const SMALL_WORKFLOW: DiagramLayout = {
  width: 400,
  height: 226,
  boxes: {
    user: [140, 0, 120, 44],
    workflow: [115, 74, 170, 60],
    content: [0, 174, 186, 46],
    analysis: [214, 174, 186, 46],
  },
  paths: {
    "u-w": [
      [200, 44],
      [200, 74],
    ],
    "w-c": [
      [200, 134],
      [200, 154],
      [93, 154],
      [93, 174],
    ],
    "w-a": [
      [200, 134],
      [200, 154],
      [307, 154],
      [307, 174],
    ],
  },
};
const WORKFLOW_STEPS: DiagramStep[] = [
  { dur: 1.0, run: ["u-w"], lit: ["user"] },
  { dur: 0.5, lit: ["workflow"] },
  { dur: 1.1, run: ["w-c", "w-a"], lit: ["workflow"] },
  { dur: 1.0, lit: ["content", "analysis"] },
  { dur: 1.1, run: ["~w-c", "~w-a"], lit: ["content", "analysis"] },
  { dur: 0.5, lit: ["workflow"] },
  { dur: 1.0, run: ["~u-w"], lit: ["workflow"] },
  { dur: 1.0, lit: ["user"] },
  { dur: 0.6 },
];

const WORKFLOW_FEATURES = [
  {
    Icon: LinkIcon,
    title: "Workflows with Chain API",
    body: "Chain steps, branch on results, or run tasks in parallel.",
  },
  {
    Icon: ShieldCheckIcon,
    title: "Typed with Zod schemas",
    body: "Validate inputs and outputs at each step.",
  },
  {
    Icon: PauseCircleIcon,
    title: "Pause and resume",
    body: "Save progress while you wait for human approval.",
  },
  {
    Icon: EyeIcon,
    title: "Real-time observability",
    body: "Inspect the timing and output of every step in VoltOps.",
  },
];

export function Workflows() {
  return (
    <section className="nre-section">
      <SectionHead
        kicker="Workflow Chain API"
        title="Run tasks in parallel"
        sub="Define the order of execution with the Workflow Chain API."
        doc="/docs/workflows/overview/"
      />
      <div className="nre-workflow">
        <CodePanel file="workflow.ts" code={WORKFLOW_CODE} centered />
        <div className="nre-workflow__diagram">
          <FlowDiagram
            width={600}
            height={170}
            compact={SMALL_WORKFLOW}
            nodes={WORKFLOW_NODES}
            edges={WORKFLOW_EDGES}
            steps={WORKFLOW_STEPS}
            label="A user request enters the workflow, which runs contentAgent and analysisAgent in parallel and returns the combined result."
          />
        </div>
      </div>
      <FeatureCards items={WORKFLOW_FEATURES} />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* RAG                                                                 */
/* ------------------------------------------------------------------ */

// Five columns on a shared grid: the two lanes line up under each other.
const RAG_NODES: DiagramNode[] = [
  // query lane
  { id: "t-embed", kind: "tag", x: 275, y: 14, w: 100, h: 26, label: ".embed()" },
  { id: "t-query", kind: "tag", x: 570, y: 14, w: 100, h: 26, label: ".query()" },
  { id: "t-rerank", kind: "tag", x: 795, y: 14, w: 100, h: 26, label: ".rerank()" },
  { id: "input", x: 0, y: 54, w: 178, h: 52, label: "Input", Icon: UserIcon },
  {
    id: "embed1",
    x: 230,
    y: 54,
    w: 190,
    h: 52,
    label: "Embedding model",
    Icon: Square3Stack3DIcon,
  },
  {
    id: "retrieval",
    kind: "core",
    x: 540,
    y: 54,
    w: 160,
    h: 52,
    label: "Retrieval",
    Icon: MagnifyingGlassIcon,
  },
  { id: "llm", x: 790, y: 54, w: 110, h: 52, label: "LLM", Icon: CpuChipIcon },
  { id: "output", x: 970, y: 54, w: 130, h: 52, label: "Output", Icon: LightBulbIcon },
  // indexing lane
  { id: "kb", x: 0, y: 184, w: 178, h: 52, label: "Knowledge base", Icon: CircleStackIcon },
  {
    id: "embed2",
    x: 230,
    y: 184,
    w: 190,
    h: 52,
    label: "Embedding model",
    Icon: Square3Stack3DIcon,
  },
  { id: "stores", x: 540, y: 184, w: 160, h: 52, label: "Vector stores", Icon: QueueListIcon },
  // providers
  {
    id: "c-rerank",
    kind: "chips",
    x: 745,
    y: 176,
    w: 200,
    h: 68,
    label: "Rerankers",
    cols: 2,
    chips: [
      { label: "Voyage", Logo: VoyageLogo },
      { label: "Cohere", Logo: CohereLogo },
      { label: "Pinecone", Logo: PineconeLogo, mono: true },
      { label: "Custom", Logo: FingerPrintIcon },
    ],
  },
  {
    id: "c-embed",
    kind: "chips",
    x: 185,
    y: 252,
    w: 280,
    h: 36,
    label: "Embedding providers",
    chips: [
      { label: "OpenAI", Logo: OpenAILogo },
      { label: "Cohere", Logo: CohereLogo },
      { label: "Voyage", Logo: VoyageLogo },
    ],
  },
  {
    id: "c-stores",
    kind: "chips",
    x: 470,
    y: 252,
    w: 300,
    h: 36,
    label: "Vector store providers",
    chips: [
      { label: "Pinecone", Logo: PineconeLogo, mono: true },
      { label: "Postgres", Logo: PostgresLogo },
      { label: "Supabase", Logo: SupabaseLogo },
    ],
  },
];

const RAG_EDGES: DiagramEdge[] = [
  {
    id: "in-e",
    pts: [
      [178, 80],
      [230, 80],
    ],
  },
  {
    id: "e-r",
    pts: [
      [420, 80],
      [540, 80],
    ],
  },
  {
    id: "r-l",
    pts: [
      [700, 80],
      [790, 80],
    ],
  },
  {
    id: "l-o",
    pts: [
      [900, 80],
      [970, 80],
    ],
  },
  {
    id: "kb-e",
    pts: [
      [178, 210],
      [230, 210],
    ],
  },
  {
    id: "e-s",
    pts: [
      [420, 210],
      [540, 210],
    ],
  },
  {
    id: "s-r",
    pts: [
      [620, 184],
      [620, 106],
    ],
  },
  {
    id: "l-c",
    pts: [
      [845, 106],
      [845, 176],
    ],
  },
];

// The indexing lane and the query lane move together, then meet at retrieval.
const SMALL_RAG: DiagramLayout = {
  width: 410,
  height: 366,
  boxes: {
    input: [0, 0, 185, 44],
    kb: [225, 0, 185, 44],
    embed1: [0, 78, 185, 44],
    embed2: [225, 78, 185, 44],
    retrieval: [0, 156, 185, 44],
    stores: [225, 156, 185, 44],
    llm: [0, 234, 185, 44],
    "t-rerank": [255, 236, 125, 40],
    output: [0, 312, 185, 44],
  },
  paths: {
    "kb-e": [
      [317.5, 44],
      [317.5, 78],
    ],
    "in-e": [
      [92.5, 44],
      [92.5, 78],
    ],
    "e-r": [
      [92.5, 122],
      [92.5, 156],
    ],
    "e-s": [
      [317.5, 122],
      [317.5, 156],
    ],
    "s-r": [
      [225, 178],
      [185, 178],
    ],
    "r-l": [
      [92.5, 200],
      [92.5, 234],
    ],
    "l-c": [
      [185, 256],
      [255, 256],
    ],
    "l-o": [
      [92.5, 278],
      [92.5, 312],
    ],
  },
};
const RAG_STEPS: DiagramStep[] = [
  { dur: 0.9, run: ["kb-e", "in-e"], lit: ["kb", "input"] },
  { dur: 0.6, lit: ["embed2", "embed1", "c-embed", "t-embed"] },
  { dur: 0.9, run: ["e-s", "e-r"], lit: ["embed2", "embed1", "c-embed", "t-embed"] },
  { dur: 0.6, lit: ["stores", "retrieval", "c-stores", "t-query"] },
  { dur: 0.8, run: ["~s-r"], lit: ["retrieval", "stores", "c-stores", "t-query"] },
  { dur: 0.8, run: ["s-r"], lit: ["retrieval", "stores", "c-stores", "t-query"] },
  { dur: 0.8, run: ["r-l"], lit: ["retrieval"] },
  { dur: 0.7, run: ["l-c"], lit: ["llm", "t-rerank"] },
  { dur: 0.7, run: ["~l-c"], lit: ["llm", "c-rerank", "t-rerank"] },
  { dur: 0.9, run: ["l-o"], lit: ["llm"] },
  { dur: 1.2, lit: ["output"] },
  { dur: 0.6 },
];

const RAG_FEATURES = [
  {
    Icon: CircleStackIcon,
    title: "Integrated Vector Database",
    body: "Store and query embeddings across providers.",
  },
  {
    Icon: FunnelIcon,
    title: "Precise Data Filtering",
    body: "Filter by source, date, or document metadata.",
  },
  {
    Icon: CpuChipIcon,
    title: "AI Agent Integration",
    body: "Let agents search your knowledge base with a tool.",
  },
  {
    Icon: MagnifyingGlassIcon,
    title: "Hybrid Search",
    body: "Combine keyword matching with vector similarity.",
  },
];

export function Rag() {
  return (
    <section className="nre-section">
      <SectionHead
        kicker="RAG"
        title="Ground answers in your data"
        sub="Retrieve relevant passages before the model generates a response."
        doc="/docs/rag/overview/"
      />
      <div className="nre-band nre-band--bleed">
        <div className="nre-rag">
          <FlowDiagram
            width={1100}
            height={300}
            compact={SMALL_RAG}
            nodes={RAG_NODES}
            edges={RAG_EDGES}
            steps={RAG_STEPS}
            label="Documents from the knowledge base are embedded into vector stores. A query is embedded, matched against the stores, reranked by the LLM and returned as output."
          />
        </div>
      </div>
      <FeatureCards items={RAG_FEATURES} />
    </section>
  );
}
