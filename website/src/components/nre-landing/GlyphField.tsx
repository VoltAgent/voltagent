import { useEffect, useRef } from "react";

export type GlyphMode = "loop" | "rain" | "field";

type GlyphFieldProps = {
  mode: GlyphMode;
  /** Glyph colour (any CSS colour). */
  color: string;
  /** Cell size in CSS pixels. */
  cell?: number;
  /** Max glyph opacity. */
  opacity?: number;
  className?: string;
};

const RAMP = " .:-=+*3>#%";

/**
 * Animated ASCII-glyph texture drawn on a canvas.
 * Decorative only: hidden from assistive tech, paused offscreen,
 * and frozen on a single frame when the user prefers reduced motion.
 */
export function GlyphField({ mode, color, cell = 14, opacity = 1, className }: GlyphFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cols = 0;
    let rows = 0;
    let dpr = 1;
    // Per-cell precomputed values (loop: distance + curve param, rain: column speeds)
    let dist: Float32Array = new Float32Array(0);
    let param: Float32Array = new Float32Array(0);
    let drops: Float32Array = new Float32Array(0);
    let speeds: Float32Array = new Float32Array(0);
    let seeds: Float32Array = new Float32Array(0);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      cols = Math.ceil(rect.width / cell);
      rows = Math.ceil(rect.height / (cell * 1.25));
      const n = cols * rows;
      seeds = new Float32Array(n);
      for (let i = 0; i < n; i++) seeds[i] = Math.random();

      if (mode === "loop") {
        // Lemniscate of Bernoulli sampled once; store nearest distance and param per cell.
        const samples: Array<[number, number, number]> = [];
        const cx = cols / 2;
        const cy = rows / 2;
        const a = Math.min(cols * 0.42, rows * 1.05);
        for (let k = 0; k < 360; k++) {
          const t = (k / 360) * Math.PI * 2;
          const s = Math.sin(t);
          const c = Math.cos(t);
          const d = 1 + s * s;
          samples.push([cx + (a * c) / d, cy + (a * s * c) / d / 1.25, t]);
        }
        dist = new Float32Array(n);
        param = new Float32Array(n);
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            let best = Number.POSITIVE_INFINITY;
            let bestT = 0;
            for (const [sx, sy, t] of samples) {
              const dx = sx - x;
              const dy = (sy - y) * 1.25;
              const dd = dx * dx + dy * dy;
              if (dd < best) {
                best = dd;
                bestT = t;
              }
            }
            dist[y * cols + x] = Math.sqrt(best);
            param[y * cols + x] = bestT;
          }
        }
      } else if (mode === "rain") {
        drops = new Float32Array(cols);
        speeds = new Float32Array(cols);
        for (let x = 0; x < cols; x++) {
          drops[x] = Math.random() * rows * 2 - rows;
          speeds[x] = 0.15 + Math.random() * 0.45;
        }
      }
    };

    // Glyph intensity (0..1) for one cell at time t (seconds).
    const intensity = (x: number, y: number, i: number, t: number) => {
      if (mode === "loop") {
        const d = dist[i];
        const band = Math.exp(-(d * d) / 9);
        const pulse = 0.55 + 0.45 * Math.sin(param[i] * 3 - t * 1.6);
        return band * pulse + (seeds[i] > 0.985 ? 0.25 : 0);
      }
      if (mode === "rain") {
        const behind = drops[x] - y;
        const trail = behind >= 0 && behind < 14 ? 1 - behind / 14 : 0;
        return seeds[i] > 0.992 ? Math.max(trail, 0.2) : trail;
      }
      const n =
        Math.sin(x * 0.18 + t * 0.7) +
        Math.sin(y * 0.22 - t * 0.5) +
        Math.sin((x + y) * 0.09 + t * 0.4);
      return Math.max(0, (n + 1.2) / 4.2);
    };

    const draw = (time: number) => {
      const t = time / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${Math.round(cell * 0.95)}px "Host Grotesk", ui-monospace, monospace`;
      ctx.textBaseline = "top";
      ctx.fillStyle = color;
      const rowH = cell * 1.25;

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const v = intensity(x, y, i, t);
          if (v < 0.06) continue;
          const flicker = (seeds[i] + t * 0.8) % 1;
          const idx = Math.min(RAMP.length - 1, Math.floor(v * (RAMP.length - 1) + flicker * 0.9));
          const ch = RAMP[idx];
          if (ch === " ") continue;
          ctx.globalAlpha = Math.min(1, v) * opacity;
          ctx.fillText(ch, x * cell, y * rowH);
        }
      }
      ctx.globalAlpha = 1;

      if (mode === "rain") {
        for (let x = 0; x < cols; x++) {
          drops[x] += speeds[x];
          if (drops[x] - 14 > rows) {
            drops[x] = -Math.random() * rows * 0.6;
            speeds[x] = 0.15 + Math.random() * 0.45;
          }
        }
      }
    };

    resize();
    let raf = 0;
    let last = 0;
    let visible = true;
    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || time - last < 50) return; // ~20fps is plenty for texture
      last = time;
      draw(time);
    };

    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    if (reduceMotion) {
      draw(4000);
    } else {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [mode, color, cell, opacity]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
