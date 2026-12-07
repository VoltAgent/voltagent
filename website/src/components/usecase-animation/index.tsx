import { BoltIcon, BookOpenIcon, QuestionMarkCircleIcon } from "@heroicons/react/24/outline";
import type React from "react";
import { useMemo } from "react";
import {
  type DiagramEdge,
  type DiagramNode,
  type DiagramStep,
  FlowDiagram,
} from "../nre-landing/FlowDiagram";
import "../nre-landing/usecase.css";
import { getUseCaseConfig, topicIcon } from "./configs";

/*
 * Hero diagram of a use case page, in the DESIGN.md flow-diagram language:
 * the business topics on top, the agent as the black core, the systems it
 * reaches below. One request runs at a time: a topic lights up, a particle
 * travels into the core, the core calls one system and the answer goes back.
 *
 * Two drawings share the same nodes and script. The wide one is used from
 * tablets up; the compact one puts topics and systems in two columns above
 * the core so the labels stay readable on a phone. CSS shows one of them.
 */

type IconType = React.ComponentType<React.SVGProps<SVGSVGElement>>;
type Item = { id: string; label: string; Icon: IconType };
type Drawing = {
  width: number;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
};

function wideDrawing(topics: Item[], systems: Item[], core: string): Drawing {
  const W = 800;
  const H = 520;
  const NODE_H = 52;
  const GAP = 40;
  const TOPIC_Y = 44;
  const SYSTEM_Y = 424;
  const CORE = { x: 340, y: 200, w: 120, h: 120 };
  const BUS_IN = 150;
  const BUS_OUT = 370;
  const mid = W / 2;

  const row = (items: Item[], y: number): DiagramNode[] => {
    const w = (W - GAP * (items.length - 1)) / items.length;
    return items.map((item, i) => ({ ...item, x: i * (w + GAP), y, w, h: NODE_H }));
  };
  const top = row(topics, TOPIC_Y);
  const bottom = row(systems, SYSTEM_Y);

  return {
    width: W,
    height: H,
    nodes: [
      { id: "cap-topics", kind: "group", x: 0, y: 0, w: 240, h: 30, label: "Topics" },
      { id: "cap-systems", kind: "group", x: 0, y: 488, w: 240, h: 30, label: "Systems" },
      ...top,
      { id: "core", kind: "core", ...CORE, label: core, Icon: BoltIcon },
      ...bottom,
    ],
    edges: [
      ...top.map((n) => ({
        id: `in-${n.id}`,
        pts: [
          [n.x + n.w / 2, TOPIC_Y + NODE_H],
          [n.x + n.w / 2, BUS_IN],
          [mid, BUS_IN],
          [mid, CORE.y],
        ] as DiagramEdge["pts"],
      })),
      ...bottom.map((n) => ({
        id: `out-${n.id}`,
        pts: [
          [mid, CORE.y + CORE.h],
          [mid, BUS_OUT],
          [n.x + n.w / 2, BUS_OUT],
          [n.x + n.w / 2, SYSTEM_Y],
        ] as DiagramEdge["pts"],
      })),
    ],
  };
}

function compactDrawing(topics: Item[], systems: Item[], core: string): Drawing {
  const W = 360;
  const COL_W = 164;
  const NODE_H = 46;
  const PITCH = 58;
  const FIRST_Y = 32;
  const RIGHT_X = W - COL_W;
  const TRUNK_IN = COL_W + 10;
  const TRUNK_OUT = RIGHT_X - 10;
  const rows = Math.max(topics.length, systems.length, 1);
  const coreY = FIRST_Y + rows * PITCH - (PITCH - NODE_H) + 48;
  const CORE = { x: (W - 104) / 2, y: coreY, w: 104, h: 104 };

  // No icons here: the columns are narrow and the label needs the room.
  const column = (items: Item[], x: number): DiagramNode[] =>
    items.map(({ id, label }, i) => ({
      id,
      label,
      x,
      y: FIRST_Y + i * PITCH,
      w: COL_W,
      h: NODE_H,
    }));
  const left = column(topics, 0);
  const right = column(systems, RIGHT_X);

  return {
    width: W,
    height: coreY + CORE.h + 10,
    nodes: [
      { id: "cap-topics", kind: "group", x: 0, y: 0, w: COL_W, h: 24, label: "Topics" },
      { id: "cap-systems", kind: "group", x: RIGHT_X, y: 0, w: COL_W, h: 24, label: "Systems" },
      ...left,
      ...right,
      { id: "core", kind: "core", ...CORE, label: core, Icon: BoltIcon },
    ],
    edges: [
      ...left.map((n) => ({
        id: `in-${n.id}`,
        pts: [
          [COL_W, n.y + NODE_H / 2],
          [TRUNK_IN, n.y + NODE_H / 2],
          [TRUNK_IN, coreY],
        ] as DiagramEdge["pts"],
      })),
      ...right.map((n) => ({
        id: `out-${n.id}`,
        pts: [
          [TRUNK_OUT, coreY],
          [TRUNK_OUT, n.y + NODE_H / 2],
          [RIGHT_X, n.y + NODE_H / 2],
        ] as DiagramEdge["pts"],
      })),
    ],
  };
}

/** One request per topic: topic, core, one system and back. */
function script(topics: Item[], systems: Item[]): DiagramStep[] {
  if (!topics.length) return [{ dur: 1 }];
  return topics.flatMap((topic, i): DiagramStep[] => {
    const system = systems.length ? systems[i % systems.length] : undefined;
    const call: DiagramStep[] = system
      ? [
          { dur: 1.0, run: [`out-${system.id}`], lit: ["core"] },
          { dur: 0.7, lit: ["core", system.id] },
          { dur: 1.0, run: [`~out-${system.id}`], lit: ["core", system.id] },
        ]
      : [];
    return [
      { dur: 1.4, run: [`in-${topic.id}`], lit: [topic.id] },
      { dur: 0.5, lit: ["core"] },
      ...call,
      { dur: 0.4, lit: ["core"] },
      { dur: 1.2, run: [`~in-${topic.id}`], lit: ["core"] },
      { dur: 0.9, lit: [topic.id] },
      { dur: 0.5 },
    ];
  });
}

interface UseCaseAnimationProps {
  slug: string;
  className?: string;
  businessTopics?: string[];
  systemCapabilities?: string[];
}

export function UseCaseAnimation({
  slug,
  className,
  businessTopics,
  systemCapabilities,
}: UseCaseAnimationProps) {
  const { wide, compact, steps, label } = useMemo(() => {
    const config = getUseCaseConfig(slug);
    let topics: Item[];
    let systems: Item[];
    if (businessTopics && systemCapabilities) {
      topics = businessTopics.map((name, i) => ({
        id: `business-${i}`,
        label: name,
        Icon: topicIcon(name, QuestionMarkCircleIcon),
      }));
      systems = systemCapabilities.map((name, i) => ({
        id: `system-${i}`,
        label: name,
        Icon: topicIcon(name, BookOpenIcon),
      }));
    } else {
      // No topics in the page data: split the slug's own nodes over the two rows.
      const items = config.nodes.map((n) => ({ id: n.id, label: n.label, Icon: n.icon }));
      const half = Math.ceil(items.length / 2);
      topics = items.slice(0, half);
      systems = items.slice(half);
    }
    const core = config.centerNode.label;
    const names = (items: Item[]) => items.map((item) => item.label).join(", ");
    return {
      wide: wideDrawing(topics, systems, core),
      compact: compactDrawing(topics, systems, core),
      steps: script(topics, systems),
      label: `${core}, the core AI agent orchestrating all operations, takes requests about ${names(
        topics,
      )} and works with ${names(systems)}.`,
    };
  }, [slug, businessTopics, systemCapabilities]);

  return (
    <div className={`nre-uc-flow nre-uc-flow--hero${className ? ` ${className}` : ""}`}>
      <div className="nre-uc-flow__wide">
        <FlowDiagram {...wide} steps={steps} label={label} />
      </div>
      <div className="nre-uc-flow__compact">
        <FlowDiagram {...compact} steps={steps} label={label} />
      </div>
    </div>
  );
}
