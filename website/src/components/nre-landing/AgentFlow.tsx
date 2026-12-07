import {
  ArrowPathRoundedSquareIcon,
  BoltIcon,
  ChatBubbleLeftRightIcon,
  CodeBracketIcon,
  LinkIcon,
} from "@heroicons/react/24/outline";
import { AirtableLogo, GitHubLogo, GmailLogo, SlackLogo } from "@site/static/img/logos";
import type React from "react";
import { useEffect, useRef } from "react";

/*
 * Request flow diagram for the hero: integrations → VoltAgent core → outputs,
 * with the core dipping into one module (LLM, Memory, RAG…) per request.
 *
 * Everything lives in one 800×560 coordinate space. Lines are SVG, nodes are
 * absolutely positioned HTML (percentages of that space), and labels scale with
 * container query units. A single rAF loop drives particles and node states via
 * refs, so React renders the diagram once and never re-renders it.
 */

const W = 800;
const H = 560;

type Pt = [number, number];

const INPUT_Y = [84, 154, 224, 294];
const OUTPUT_Y = INPUT_Y;
const NODE_W = 150;
const NODE_H = 48;
const CORE_SIZE = 116;
const CORE = { x: (W - CORE_SIZE) / 2, y: 189 - CORE_SIZE / 2, w: CORE_SIZE, h: CORE_SIZE };
const CORE_CY = CORE.y + CORE.h / 2;
const TRUNK_IN_X = 246;
const TRUNK_OUT_X = W - TRUNK_IN_X;
const BUS_Y = 420;
const STATUS_Y = 338;
const MODULE_Y = 476;
const MODULE_W = 128;
const MODULE_H = 46;
const MODULE_X = [0, 168, 336, 504, 672]; // left edges, flush with both columns

const INPUTS: Array<{ label: string; Logo: React.ComponentType<{ className?: string }> }> = [
  { label: "Airtable", Logo: AirtableLogo },
  { label: "GitHub", Logo: GitHubLogo },
  { label: "Slack", Logo: SlackLogo },
  { label: "Gmail", Logo: GmailLogo },
];

const OUTPUTS: Array<{ label: string; Icon: React.ComponentType<React.SVGProps<SVGSVGElement>> }> =
  [
    { label: "AI response", Icon: ChatBubbleLeftRightIcon },
    { label: "Automations", Icon: ArrowPathRoundedSquareIcon },
    { label: "API response", Icon: CodeBracketIcon },
    { label: "Webhooks", Icon: LinkIcon },
  ];

const MODULES = [
  { label: "LLM", op: "llm.generate" },
  { label: "Memory", op: "memory.read" },
  { label: "RAG", op: "retriever.search" },
  { label: "Tools", op: "tool.call" },
  { label: "Workflow", op: "workflow.step" },
];

// Orthogonal routes. Every trigger joins one trunk into the core, every output
// leaves on one trunk, and the modules hang off a single bus below.
const inputRoute = (i: number): Pt[] => [
  [NODE_W, INPUT_Y[i]],
  [TRUNK_IN_X, INPUT_Y[i]],
  [TRUNK_IN_X, CORE_CY],
  [CORE.x, CORE_CY],
];
const outputRoute = (o: number): Pt[] => [
  [CORE.x + CORE.w, CORE_CY],
  [TRUNK_OUT_X, CORE_CY],
  [TRUNK_OUT_X, OUTPUT_Y[o]],
  [W - NODE_W, OUTPUT_Y[o]],
];
const moduleRoute = (m: number): Pt[] => {
  const cx = MODULE_X[m] + MODULE_W / 2;
  return [
    [W / 2, CORE.y + CORE.h],
    [W / 2, BUS_Y],
    [cx, BUS_Y],
    [cx, MODULE_Y],
  ];
};

const toPath = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

function pointAt(pts: Pt[], f: number): Pt {
  const lens = pts.slice(1).map((p, i) => Math.abs(p[0] - pts[i][0]) + Math.abs(p[1] - pts[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, f)) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] ? d / lens[i] : 0;
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k,
      ];
    }
    d -= lens[i];
  }
  return pts[pts.length - 1];
}

// One request at a time, in order: trigger → core → module → core → output.
// Timeline per request (seconds)
const PHASES = [
  ["in", 1.8], // particle travels from the trigger into the core
  ["think", 0.5], // core busy before calling a module
  ["modDown", 0.8], // core → module
  ["modHold", 0.6], // module working
  ["modUp", 0.8], // module → core
  ["out", 1.8], // core → output
  ["done", 1.0], // output lit
  ["gap", 0.6], // quiet beat before the next request
] as const;
type Phase = (typeof PHASES)[number][0];
const CYCLE = PHASES.reduce((sum, [, d]) => sum + d, 0);

// Deterministic pseudo-random so the sequence looks varied but stays stable
const rand = (k: number, salt: number) => {
  const x = Math.sin(k * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const requestFor = (k: number) => ({
  input: k % INPUTS.length,
  module: Math.floor(rand(k, 1) * MODULES.length),
  output: Math.floor(rand(k, 2) * OUTPUTS.length),
});

function phaseAt(t: number): { k: number; phase: Phase; f: number } {
  const k = Math.floor(t / CYCLE);
  let lt = t - k * CYCLE;
  for (const [phase, d] of PHASES) {
    if (lt < d) return { k, phase, f: lt / d };
    lt -= d;
  }
  return { k, phase: "gap", f: 1 };
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export function AgentFlow() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const q = <T extends Element>(sel: string) =>
      Array.from(root.querySelectorAll<T & HTMLElement>(sel));
    const inputs = q("[data-in]");
    const outputs = q("[data-out]");
    const modules = q("[data-mod]");
    const inPaths = q<SVGPathElement>("[data-in-path]");
    const outPaths = q<SVGPathElement>("[data-out-path]");
    const modPaths = q<SVGPathElement>("[data-mod-path]");
    const particle = root.querySelector<HTMLElement>("[data-particle]");
    const core = root.querySelector<HTMLElement>("[data-core]");
    const status = root.querySelector<HTMLElement>("[data-status]");

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = true;
    let start = performance.now();
    let pausedAt = 0;

    const render = (t: number) => {
      const { k, phase, f } = phaseAt(t);
      const r = requestFor(k);
      let pos: Pt | null = null;
      if (phase === "in") pos = pointAt(inputRoute(r.input), f);
      else if (phase === "modDown") pos = pointAt(moduleRoute(r.module), f);
      else if (phase === "modHold") pos = pointAt(moduleRoute(r.module), 1);
      else if (phase === "modUp") pos = pointAt(moduleRoute(r.module), 1 - f);
      else if (phase === "out") pos = pointAt(outputRoute(r.output), f);

      if (particle) {
        particle.style.opacity = pos ? "1" : "0";
        if (pos) {
          particle.style.left = pct(pos[0], W);
          particle.style.top = pct(pos[1], H);
        }
      }

      const inOn = phase === "in";
      const modOn = phase === "modDown" || phase === "modHold" || phase === "modUp";
      const coreOn = phase === "think" || modOn;
      inputs.forEach((n, i) => n.classList.toggle("is-on", inOn && i === r.input));
      inPaths.forEach((n, i) => n.classList.toggle("is-on", inOn && i === r.input));
      modules.forEach((n, i) =>
        n.classList.toggle("is-on", (phase === "modHold" || phase === "modUp") && i === r.module),
      );
      modPaths.forEach((n, i) => n.classList.toggle("is-on", modOn && i === r.module));
      outPaths.forEach((n, i) => n.classList.toggle("is-on", phase === "out" && i === r.output));
      outputs.forEach((n, i) => n.classList.toggle("is-on", phase === "done" && i === r.output));
      core?.classList.toggle("is-on", coreOn);
      if (status) {
        status.textContent = coreOn
          ? modOn
            ? MODULES[r.module].op
            : `${INPUTS[r.input].label.toLowerCase()} event`
          : phase === "out" || phase === "done"
            ? `→ ${OUTPUTS[r.output].label.toLowerCase()}`
            : "listening";
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      render((now - start) / 1000);
    };

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !visible) start += performance.now() - pausedAt;
      if (!entry.isIntersecting && visible) pausedAt = performance.now();
      visible = entry.isIntersecting;
    });
    io.observe(root);

    if (reduceMotion) {
      render(CYCLE + 1.8 + 0.5 + 0.8 + 0.3); // one representative frame (module working)
    } else {
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  return (
    <div className="nre-flow">
      <div className="nre-flow__stage" ref={rootRef}>
        <svg
          className="nre-flow__lines"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {INPUTS.map((_, i) => (
            <path key={`in-${INPUTS[i].label}`} data-in-path d={toPath(inputRoute(i))} />
          ))}
          {OUTPUTS.map((_, o) => (
            <path key={`out-${OUTPUTS[o].label}`} data-out-path d={toPath(outputRoute(o))} />
          ))}
          {MODULES.map((_, m) => (
            <path key={`mod-${MODULES[m].label}`} data-mod-path d={toPath(moduleRoute(m))} />
          ))}
        </svg>

        {INPUTS.map(({ label, Logo }, i) => (
          <div
            key={label}
            data-in
            className="nre-flow__node nre-flow__node--in"
            style={box(0, INPUT_Y[i] - NODE_H / 2, NODE_W, NODE_H)}
          >
            <Logo className="nre-flow__logo" />
            <span>{label}</span>
          </div>
        ))}

        <div data-core className="nre-flow__core" style={box(CORE.x, CORE.y, CORE.w, CORE.h)}>
          <BoltIcon className="nre-flow__bolt" strokeWidth={1.2} />
          <span className="nre-flow__core-label">VoltAgent</span>
        </div>

        <span
          data-status
          className="nre-flow__status"
          style={{ left: "50%", top: pct(STATUS_Y, H) }}
        >
          listening
        </span>

        {MODULES.map(({ label }, m) => (
          <div
            key={label}
            data-mod
            className="nre-flow__module"
            style={box(MODULE_X[m], MODULE_Y, MODULE_W, MODULE_H)}
          >
            {label}
          </div>
        ))}

        {OUTPUTS.map(({ label, Icon }, o) => (
          <div
            key={label}
            data-out
            className="nre-flow__node nre-flow__node--out"
            style={box(W - NODE_W, OUTPUT_Y[o] - NODE_H / 2, NODE_W, NODE_H)}
          >
            <Icon className="nre-flow__icon" strokeWidth={1.2} />
            <span>{label}</span>
          </div>
        ))}

        <span data-particle className="nre-flow__particle" />

        <span className="nre-flow__caption nre-flow__caption--in" style={box(0, 14, NODE_W, 30)}>
          Triggers
        </span>
        <span
          className="nre-flow__caption nre-flow__caption--out"
          style={box(W - NODE_W, 14, NODE_W, 30)}
        >
          Outputs
        </span>
      </div>
    </div>
  );
}

function box(x: number, y: number, w: number, h: number): React.CSSProperties {
  return { left: pct(x, W), top: pct(y, H), width: pct(w, W), height: pct(h, H) };
}
