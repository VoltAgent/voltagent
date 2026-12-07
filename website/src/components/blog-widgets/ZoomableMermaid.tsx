import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import clsx from "clsx";
import mermaid from "mermaid";
import React, { useEffect, useId, useState } from "react";
import styles from "./ZoomableMermaid.module.css";

interface ZoomableMermaidProps {
  chart: string;
}

interface MermaidThemeConfig {
  options?: Record<string, unknown>;
}

/**
 * A mermaid diagram that opens full screen on click. It is drawn with the
 * site's mermaid options (themeConfig.mermaid in docusaurus.config.ts) and
 * styled by src/css/mermaid-theme.css through the `va-mermaid` class, so it
 * matches the fenced ```mermaid blocks.
 */
export default function ZoomableMermaid({ chart }: ZoomableMermaidProps): JSX.Element {
  const { siteConfig } = useDocusaurusContext();
  const options = (siteConfig.themeConfig.mermaid as MermaidThemeConfig | undefined)?.options;
  const [isZoomed, setIsZoomed] = useState(false);
  const [svg, setSvg] = useState<string>("");
  // every diagram on a page needs its own id, or their generated styles collide
  const renderId = `va-mermaid-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  useEffect(() => {
    let cancelled = false;

    mermaid.initialize({
      ...options,
      startOnLoad: false,
      theme: "base",
      securityLevel: "loose",
    });

    const renderChart = async () => {
      try {
        // measure labels with the real typeface, not the fallback
        await document.fonts?.ready;
        const { svg: rendered } = await mermaid.render(renderId, chart);
        if (!cancelled) {
          setSvg(rendered);
        }
      } catch (error) {
        console.error("Failed to render Mermaid diagram:", error);
      }
    };

    renderChart();

    return () => {
      cancelled = true;
    };
  }, [chart, options, renderId]);

  return (
    <div className={styles.container}>
      <div
        className={clsx("va-mermaid", styles.mermaidWrapper, isZoomed && styles.zoomed, {
          "va-mermaid--zoomed": isZoomed,
        })}
        onClick={() => setIsZoomed(!isZoomed)}
      >
        <div
          className={styles.diagram}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: ignore
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="va-mermaid__hint">{isZoomed ? "Click to close" : "Click to zoom"}</div>
      </div>
      {isZoomed && <div className={styles.overlay} onClick={() => setIsZoomed(false)} />}
    </div>
  );
}
