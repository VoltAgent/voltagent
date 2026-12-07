import { useEffect, useRef } from "react";

type PixelPulseProps = {
  /** Cell colour: a hex value or a `var(--token)` reference. */
  color?: string;
  /** Panel colour behind the cells. */
  background?: string;
  speed?: number;
  /** Cells across the width; the cell size is clamped to 8–20px. */
  density?: number;
  className?: string;
};

/** Resolve a `var(--token)` reference, or pass a literal colour through. */
function cssColor(el: HTMLElement, color: string, fallback: string): string {
  if (!color.startsWith("var(")) return color;
  const name = color.slice(4, -1).trim();
  return getComputedStyle(el).getPropertyValue(name).trim() || fallback;
}

function hexRgb(hex: string): [number, number, number] {
  let c = hex.replace("#", "").trim();
  if (c.length === 3) {
    c = c
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  const n = Number.parseInt(c, 16);
  if (Number.isNaN(n)) return [13, 17, 15];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * The VoltAgent bolt as a polygon on a 24-unit square. Same silhouette as the
 * logo mark, with the top and bottom ends cut flat so they do not thin out
 * into single-cell tails once the shape is drawn in cells.
 */
const BOLT: Array<[number, number]> = [
  [12.7, 1.5],
  [15.6, 1.5],
  [13.5, 9.5],
  [19.8, 9.5],
  [11.3, 22.5],
  [8.4, 22.5],
  [10.5, 14.5],
  [4.2, 14.5],
];
const BOLT_HEIGHT = 21;
const BOLT_WIDTH = 15.6;
/** Sample points per cell side when measuring how much of a cell the bolt covers. */
const SAMPLES = 4;

function inBolt(px: number, py: number): boolean {
  let inside = false;
  for (let i = 0, j = BOLT.length - 1; i < BOLT.length; j = i++) {
    const [xi, yi] = BOLT[i];
    const [xj, yj] = BOLT[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Pixel Pulse: a wall of small square cells in one ink tone. Rings travel out
 * from the centre as a brightness wave, and the cells inside the VoltAgent
 * bolt are always darker than the rest, so the mark stays readable while the
 * pulse moves through it.
 *
 * Decorative only: hidden from assistive tech, paused while offscreen or in a
 * hidden tab, and held on one frame when the user prefers reduced motion.
 */
export function PixelPulse({
  color = "var(--nre-ink)",
  background = "var(--nre-stone)",
  speed = 1,
  density = 56,
  className,
}: PixelPulseProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bg = cssColor(canvas, background, "#d7d6d3");
    const [cr, cg, cb] = hexRgb(cssColor(canvas, color, "#0d110f"));

    let w = 0;
    let h = 0;
    let cell = 16;
    let cols = 0;
    let rows = 0;
    let offsetX = 0;
    let offsetY = 0;
    // share of each cell that lies inside the bolt, 0 to 1
    let cover = new Float32Array(0);
    let raf = 0;
    let inView = true;
    const started = performance.now();

    const layout = () => {
      cell = Math.min(20, Math.max(8, w / density));
      cols = Math.ceil(w / cell) + 1;
      rows = Math.ceil(h / cell) + 1;
      // centre the grid so the bolt is symmetric around the panel centre
      offsetX = (w - cols * cell) / 2 + cell / 2;
      offsetY = (h - rows * cell) / 2 + cell / 2;
      const scale = Math.min((h * 0.76) / BOLT_HEIGHT, (w * 0.8) / BOLT_WIDTH);
      cover = new Float32Array(cols * rows);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          let hits = 0;
          for (let sy = 0; sy < SAMPLES; sy++) {
            for (let sx = 0; sx < SAMPLES; sx++) {
              const px = offsetX + (i - 0.5 + (sx + 0.5) / SAMPLES) * cell;
              const py = offsetY + (j - 0.5 + (sy + 0.5) / SAMPLES) * cell;
              if (inBolt((px - w / 2) / scale + 12, (py - h / 2) / scale + 12)) hits++;
            }
          }
          const share = hits / (SAMPLES * SAMPLES);
          // a cell that is mostly inside is fully part of the mark, a sliver is dropped
          cover[j * cols + i] = share > 0.7 ? 1 : share < 0.25 ? 0 : share;
        }
      }
    };

    const draw = (t: number) => {
      const s = t * speed;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const side = cell * 0.78;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = offsetX + i * cell;
          const y = offsetY + j * cell;
          const d = Math.hypot(x - w / 2, y - h / 2);
          let v = 0.5 + 0.5 * Math.sin(d * 0.02 - s * 2);
          // Contrast: lit bands bloom, gaps go quiet.
          v = Math.min(1, Math.max(0, (v - 0.25) / 0.65));
          v = v * v * (3 - 2 * v);
          const k = cover[j * cols + i];
          const alpha = 0.03 + 0.07 * v + k * (0.21 + 0.37 * v);
          ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
          ctx.fillRect(x - side / 2, y - side / 2, side, side);
        }
      }
    };

    const frame = () => {
      draw((performance.now() - started) / 1000);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (reduceMotion || raf || !inView || document.hidden) return;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout();
      // Reduced motion still gets a composed frame, not a blank tile.
      draw(reduceMotion ? 2.5 : (performance.now() - started) / 1000);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const io = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true;
      if (inView) start();
      else stop();
    });
    io.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [color, background, speed, density]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
