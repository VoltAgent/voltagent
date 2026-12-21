import type React from "react";
import { useEffect, useRef } from "react";

/*
 * Data-driven version of the hero flow, used by the Supervisor, Workflow and
 * RAG sections. Nodes are HTML boxes and edges are SVG polylines in one
 * coordinate space; a script of steps says which edges carry a particle and
 * which nodes are lit. One rAF loop drives it through refs, so React renders
 * the diagram once.
 */

export type Pt = [number, number];

type IconType = React.ComponentType<{ className?: string }>;

export type DiagramNode = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  /** Second line, set in mono (model name, method call…). */
  sub?: string;
  /**
   * core = filled anchor node, tag = small mono label, group = dashed frame,
   * chips = a set of logo chips (providers) instead of a single label.
   */
  kind?: "node" | "core" | "tag" | "group" | "chips";
  /** Keep the label as written (identifiers) instead of uppercasing it. */
  code?: boolean;
  Icon?: IconType;
  /** `mono` draws a logo in the text colour, for marks that are too pale on a light surface. */
  chips?: Array<{ label: string; Logo: IconType; mono?: boolean }>;
  /** Columns for a chips node; defaults to one row. */
  cols?: number;
};

export type DiagramEdge = { id: string; pts: Pt[] };

export type DiagramStep = {
  /** Seconds. */
  dur: number;
  /** Edge ids that carry a particle during this step. Prefix with "~" to travel backwards. */
  run?: string[];
  /** Node ids lit during this step. */
  lit?: string[];
};

export type DiagramLayout = {
  width: number;
  height: number;
  boxes: Record<string, [x: number, y: number, w: number, h: number]>;
  paths: Record<string, Pt[]>;
};

type Props = {
  compact?: DiagramLayout;
  width: number;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  steps: DiagramStep[];
  theme?: "light" | "dark";
  label: string;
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

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Render both layouts in the initial HTML so a small screen never flashes the wide graph.
export function FlowDiagram({ compact, ...props }: Props) {
  if (!compact) return <DiagramCanvas {...props} />;
  return (
    <>
      <div className="nre-graph-wide">
        <DiagramCanvas {...props} />
      </div>
      <div className="nre-graph-compact">
        <DiagramCanvas
          {...props}
          width={compact.width}
          height={compact.height}
          nodes={props.nodes
            .filter((n) => compact.boxes[n.id])
            .map((n) => {
              const [x, y, w, h] = compact.boxes[n.id];
              return { ...n, x, y, w, h, sub: n.kind === "core" ? n.sub : undefined };
            })}
          edges={props.edges.map((e) => ({ ...e, pts: compact.paths[e.id] }))}
        />
      </div>
    </>
  );
}

function DiagramCanvas({ width, height, nodes, edges, steps, theme = "light", label }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const maxParticles = Math.max(1, ...steps.map((s) => s.run?.length ?? 0));

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nodeEls = Array.from(root.querySelectorAll<HTMLElement>("[data-node]"));
    const edgeEls = Array.from(root.querySelectorAll<SVGPathElement>("[data-edge]"));
    const particles = Array.from(root.querySelectorAll<HTMLElement>("[data-particle]"));
    const edgeById = new Map(edges.map((e) => [e.id, e.pts]));
    const total = steps.reduce((sum, s) => sum + s.dur, 0);

    let raf = 0;
    let visible = false;
    let start = performance.now();
    let pausedAt = start;
    let current = -1;

    const enter = (index: number) => {
      current = index;
      const step = steps[index];
      const lit = new Set(step.lit ?? []);
      const run = new Set((step.run ?? []).map((id) => id.replace("~", "")));
      for (const el of nodeEls) el.classList.toggle("is-on", lit.has(el.dataset.node ?? ""));
      for (const el of edgeEls) el.classList.toggle("is-on", run.has(el.dataset.edge ?? ""));
    };

    const render = (t: number) => {
      let lt = t % total;
      let index = 0;
      while (index < steps.length - 1 && lt >= steps[index].dur) {
        lt -= steps[index].dur;
        index++;
      }
      if (index !== current) enter(index);
      const step = steps[index];
      const f = ease(Math.min(1, lt / step.dur));
      particles.forEach((el, i) => {
        const id = step.run?.[i];
        const pts = id ? edgeById.get(id.replace("~", "")) : undefined;
        if (!id || !pts) {
          el.style.opacity = "0";
          return;
        }
        const [x, y] = pointAt(pts, id.startsWith("~") ? 1 - f : f);
        el.style.opacity = "1";
        el.style.left = `${(x / width) * 100}%`;
        el.style.top = `${(y / height) * 100}%`;
      });
    };

    const loop = (now: number) => {
      render((now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      enter(0);
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === visible) return;
      visible = entry.isIntersecting;
      if (visible) {
        start += performance.now() - pausedAt;
        raf = requestAnimationFrame(loop);
      } else {
        pausedAt = performance.now();
        cancelAnimationFrame(raf);
      }
    });
    io.observe(root);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [edges, steps, width, height]);

  const box = (n: DiagramNode): React.CSSProperties => ({
    left: `${(n.x / width) * 100}%`,
    top: `${(n.y / height) * 100}%`,
    width: `${(n.w / width) * 100}%`,
    height: `${(n.h / height) * 100}%`,
  });

  return (
    <div className={`nre-diagram nre-diagram--${theme}`}>
      <div
        className="nre-diagram__stage"
        ref={rootRef}
        role="img"
        aria-label={label}
        style={
          {
            aspectRatio: `${width} / ${height}`,
            "--nre-d-w": width,
            minWidth: Math.round(width * 0.62),
          } as React.CSSProperties
        }
      >
        <svg
          className="nre-diagram__lines"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {edges.map((e) => (
            <path key={e.id} data-edge={e.id} d={toPath(e.pts)} />
          ))}
        </svg>
        {nodes.map((n) => (
          <div
            key={n.id}
            data-node={n.id}
            className={`nre-diagram__node nre-diagram__node--${n.kind ?? "node"}${
              n.code ? " nre-diagram__node--code" : ""
            }${n.Icon && (n.kind ?? "node") === "node" ? " nre-diagram__node--icon" : ""}`}
            style={box(n)}
          >
            {n.kind === "chips" ? (
              <span
                className="nre-diagram__chips"
                style={{ gridTemplateColumns: `repeat(${n.cols ?? n.chips?.length ?? 1}, auto)` }}
              >
                {n.chips?.map(({ label: chip, Logo, mono }) => (
                  <span key={chip} className="nre-diagram__chip">
                    <Logo
                      className={`nre-diagram__chip-logo${
                        mono ? " nre-diagram__chip-logo--mono" : ""
                      }`}
                    />
                    {chip}
                  </span>
                ))}
              </span>
            ) : (
              <>
                {n.Icon && <n.Icon className="nre-diagram__icon" />}
                <span className="nre-diagram__text">
                  <span className="nre-diagram__label">{n.label}</span>
                  {n.sub && <span className="nre-diagram__sub">{n.sub}</span>}
                </span>
              </>
            )}
          </div>
        ))}
        {Array.from({ length: maxParticles }, (_, i) => `p${i}`).map((id) => (
          <span key={id} data-particle className="nre-diagram__particle" />
        ))}
      </div>
    </div>
  );
}
