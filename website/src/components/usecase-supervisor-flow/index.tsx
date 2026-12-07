import {
  ClipboardDocumentListIcon,
  CpuChipIcon,
  QuestionMarkCircleIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { useMemo } from "react";
import {
  type DiagramEdge,
  type DiagramNode,
  type DiagramStep,
  FlowDiagram,
} from "../nre-landing/FlowDiagram";
import "../nre-landing/usecase.css";
import { resolveUseCaseIcon } from "../nre-landing/usecaseIcons";

/*
 * Supervisor diagram of a use case page, in the DESIGN.md flow-diagram
 * language: a user request reaches the supervisor (the black core), which
 * reads conversation memory, dispatches to every sub-agent at once, lets them
 * call the tools, and answers through the middle agent.
 *
 * Two drawings share the same nodes and script: a wide one that reads left to
 * right, and a compact one that reads top to bottom for narrow screens. CSS
 * shows one of them.
 */

interface FlowNode {
  id: string;
  label: string;
  sublabel: string;
  icon: string;
}

interface UseCaseSupervisorFlowProps {
  className?: string;
  /** Second line of the supervisor node. */
  system?: string;
  agents?: FlowNode[];
  tools?: FlowNode[];
}

type Drawing = {
  width: number;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
};

const NONE: FlowNode[] = [];

const agentId = (a: FlowNode) => `agent-${a.id}`;
const toolId = (t: FlowNode) => `tool-${t.id}`;

const asNode = (
  item: FlowNode,
  id: string,
  box: { x: number; y: number; w: number; h: number },
): DiagramNode => ({
  id,
  label: item.label,
  sub: item.sublabel,
  Icon: resolveUseCaseIcon(item.icon, QuestionMarkCircleIcon),
  ...box,
});

function wideDrawing(agents: FlowNode[], tools: FlowNode[], system: string): Drawing {
  const NODE_H = 60;
  const GAP = 20;
  const FRAME_TOP = 44; // room for the group label
  const FRAME_PAD = 18;
  const USER = { x: 0, w: 124 };
  const LEAD = { x: 204, w: 236 };
  const AGENT = { x: 558, w: 244 };
  const TOOL = { x: 918, w: 204 };
  const DISPATCH_X = 490;
  const JOIN_X = 850;
  const SPLIT_X = 870;
  const W = TOOL.x + TOOL.w + FRAME_PAD;

  const stack = (count: number) => (count ? count * NODE_H + (count - 1) * GAP : 0);
  const body = Math.max(stack(agents.length), stack(tools.length), 80);
  const cy = FRAME_TOP + body / 2;
  const yOf = (count: number, i: number) => cy - stack(count) / 2 + i * (NODE_H + GAP);
  const frame = (label: string, id: string, x: number, w: number, count: number): DiagramNode => ({
    id,
    kind: "group",
    label,
    x: x - FRAME_PAD,
    y: yOf(count, 0) - FRAME_TOP,
    w: w + FRAME_PAD * 2,
    h: FRAME_TOP + stack(count) + FRAME_PAD,
  });
  const memoryY = cy + 40 + 70;

  const agentNodes = agents.map((a, i) =>
    asNode(a, agentId(a), { x: AGENT.x, y: yOf(agents.length, i), w: AGENT.w, h: NODE_H }),
  );
  const toolNodes = tools.map((t, i) =>
    asNode(t, toolId(t), { x: TOOL.x, y: yOf(tools.length, i), w: TOOL.w, h: NODE_H }),
  );

  return {
    width: W,
    height: Math.max(FRAME_TOP + body + FRAME_PAD, memoryY + NODE_H) + 8,
    nodes: [
      ...(agents.length
        ? [frame("Sub-Agents", "group-agents", AGENT.x, AGENT.w, agents.length)]
        : []),
      ...(tools.length ? [frame("Tools", "group-tools", TOOL.x, TOOL.w, tools.length)] : []),
      { id: "user", ...USER, y: cy - 30, h: NODE_H, label: "User", sub: "Request", Icon: UserIcon },
      {
        id: "supervisor",
        kind: "core",
        ...LEAD,
        y: cy - 40,
        h: 80,
        label: "Supervisor",
        sub: system,
        Icon: CpuChipIcon,
      },
      {
        id: "memory",
        ...LEAD,
        y: memoryY,
        h: NODE_H,
        label: "Conversation Memory",
        sub: "Context",
        Icon: ClipboardDocumentListIcon,
      },
      ...agentNodes,
      ...toolNodes,
    ],
    edges: [
      {
        id: "u-s",
        pts: [
          [USER.x + USER.w, cy],
          [LEAD.x, cy],
        ],
      },
      {
        id: "s-m",
        pts: [
          [LEAD.x + LEAD.w / 2, cy + 40],
          [LEAD.x + LEAD.w / 2, memoryY],
        ],
      },
      ...agentNodes.map((n) => ({
        id: `s-${n.id}`,
        pts: [
          [LEAD.x + LEAD.w, cy],
          [DISPATCH_X, cy],
          [DISPATCH_X, n.y + NODE_H / 2],
          [AGENT.x, n.y + NODE_H / 2],
        ] as DiagramEdge["pts"],
      })),
      ...agentNodes.map((n) => ({
        id: `${n.id}-x`,
        pts: [
          [AGENT.x + AGENT.w, n.y + NODE_H / 2],
          [JOIN_X, n.y + NODE_H / 2],
          [JOIN_X, cy],
          [SPLIT_X, cy],
        ] as DiagramEdge["pts"],
      })),
      ...toolNodes.map((n) => ({
        id: `x-${n.id}`,
        pts: [
          [SPLIT_X, cy],
          [SPLIT_X, n.y + NODE_H / 2],
          [TOOL.x, n.y + NODE_H / 2],
        ] as DiagramEdge["pts"],
      })),
    ],
  };
}

function compactDrawing(agents: FlowNode[], tools: FlowNode[], system: string): Drawing {
  const W = 360;
  const NODE_H = 52;
  const GAP = 12;
  const FRAME_TOP = 40;
  const FRAME_PAD = 18;
  const INSET = 30; // the buses run in the frame's side margins
  const BUS_LEFT = INSET / 2;
  const BUS_RIGHT = W - INSET / 2;
  const USER = { x: 0, y: 0, w: 140, h: 56 };
  const MEMORY = { x: 160, y: 0, w: 200, h: 56 };
  // inset so the frame the core shows while working stays inside the drawing
  const LEAD = { x: 6, y: 92, w: W - 12, h: 64 };

  const stack = (count: number) => (count ? count * NODE_H + (count - 1) * GAP : 0);
  const frameH = (count: number) => FRAME_TOP + stack(count) + FRAME_PAD;
  const agentsTop = LEAD.y + LEAD.h + 40;
  const toolsTop = agentsTop + (agents.length ? frameH(agents.length) + 28 : 0);
  const box = (top: number, i: number) => ({
    x: INSET,
    y: top + FRAME_TOP + i * (NODE_H + GAP),
    w: W - INSET * 2,
    h: NODE_H,
  });
  const agentNodes = agents.map((a, i) => asNode(a, agentId(a), box(agentsTop, i)));
  const toolNodes = tools.map((t, i) => asNode(t, toolId(t), box(toolsTop, i)));
  const joinY = toolsTop - 14;
  const height = (tools.length ? toolsTop + frameH(tools.length) : toolsTop - 28) + 6;

  return {
    width: W,
    height,
    nodes: [
      ...(agents.length
        ? [
            {
              id: "group-agents",
              kind: "group" as const,
              label: "Sub-Agents",
              x: 0,
              y: agentsTop,
              w: W,
              h: frameH(agents.length),
            },
          ]
        : []),
      ...(tools.length
        ? [
            {
              id: "group-tools",
              kind: "group" as const,
              label: "Tools",
              x: 0,
              y: toolsTop,
              w: W,
              h: frameH(tools.length),
            },
          ]
        : []),
      { id: "user", ...USER, label: "User", sub: "Request", Icon: UserIcon },
      { id: "memory", ...MEMORY, label: "Conversation Memory", sub: "Context" },
      {
        id: "supervisor",
        kind: "core",
        ...LEAD,
        label: "Supervisor",
        sub: system,
        Icon: CpuChipIcon,
      },
      ...agentNodes,
      ...toolNodes,
    ],
    edges: [
      {
        id: "u-s",
        pts: [
          [USER.w / 2, USER.h],
          [USER.w / 2, LEAD.y],
        ],
      },
      {
        id: "s-m",
        pts: [
          [MEMORY.x + MEMORY.w / 2, LEAD.y],
          [MEMORY.x + MEMORY.w / 2, MEMORY.h],
        ],
      },
      ...agentNodes.map((n) => ({
        id: `s-${n.id}`,
        pts: [
          [W / 2, LEAD.y + LEAD.h],
          [W / 2, LEAD.y + LEAD.h + 20],
          [BUS_LEFT, LEAD.y + LEAD.h + 20],
          [BUS_LEFT, n.y + NODE_H / 2],
          [INSET, n.y + NODE_H / 2],
        ] as DiagramEdge["pts"],
      })),
      ...agentNodes.map((n) => ({
        id: `${n.id}-x`,
        pts: [
          [W - INSET, n.y + NODE_H / 2],
          [BUS_RIGHT, n.y + NODE_H / 2],
          [BUS_RIGHT, joinY],
        ] as DiagramEdge["pts"],
      })),
      ...toolNodes.map((n) => ({
        id: `x-${n.id}`,
        pts: [
          [BUS_RIGHT, joinY],
          [BUS_RIGHT, n.y + NODE_H / 2],
          [W - INSET, n.y + NODE_H / 2],
        ] as DiagramEdge["pts"],
      })),
    ],
  };
}

/** Request in, memory read, parallel dispatch, tool calls, answer back through the middle agent. */
function script(agents: FlowNode[], tools: FlowNode[]): DiagramStep[] {
  const agentIds = agents.map(agentId);
  const toolIds = tools.map(toolId);
  const middle = agentIds[Math.floor(agentIds.length / 2)];
  const memory: DiagramStep[] = [
    { dur: 0.6, run: ["s-m"], lit: ["supervisor"] },
    { dur: 0.5, lit: ["supervisor", "memory"] },
    { dur: 0.6, run: ["~s-m"], lit: ["supervisor", "memory"] },
  ];
  const work: DiagramStep[] = agentIds.length
    ? [
        { dur: 1.1, run: agentIds.map((id) => `s-${id}`), lit: ["supervisor"] },
        { dur: 0.6, lit: agentIds },
        ...(toolIds.length
          ? [
              { dur: 0.8, run: agentIds.map((id) => `${id}-x`), lit: agentIds },
              { dur: 0.7, run: toolIds.map((id) => `x-${id}`), lit: agentIds },
              { dur: 0.8, lit: toolIds },
              { dur: 0.7, run: toolIds.map((id) => `~x-${id}`), lit: toolIds },
              { dur: 0.8, run: [`~${middle}-x`], lit: [middle] },
            ]
          : []),
        { dur: 1.1, run: [`~s-${middle}`], lit: [middle] },
      ]
    : [];
  return [
    { dur: 1.2, run: ["u-s"], lit: ["user"] },
    { dur: 0.4, lit: ["supervisor"] },
    ...memory,
    ...work,
    ...memory,
    { dur: 1.2, run: ["~u-s"], lit: ["supervisor"] },
    { dur: 1.0, lit: ["user"] },
    { dur: 0.6 },
  ];
}

export function UseCaseSupervisorFlow({
  className,
  system = "Customer Support System",
  agents = NONE,
  tools = NONE,
}: UseCaseSupervisorFlowProps) {
  const { wide, compact, steps, label } = useMemo(() => {
    const names = (items: FlowNode[]) => items.map((item) => item.label).join(", ");
    return {
      wide: wideDrawing(agents, tools, system),
      compact: compactDrawing(agents, tools, system),
      steps: script(agents, tools),
      label: `A user request reaches the supervisor, which reads conversation memory, dispatches to ${names(
        agents,
      )}, and uses ${names(tools)} before answering.`,
    };
  }, [agents, tools, system]);

  return (
    <div className={`nre-uc-flow nre-uc-flow--supervisor${className ? ` ${className}` : ""}`}>
      <div className="nre-uc-flow__wide">
        <FlowDiagram {...wide} steps={steps} label={label} />
      </div>
      <div className="nre-uc-flow__compact">
        <FlowDiagram {...compact} steps={steps} label={label} />
      </div>
    </div>
  );
}
