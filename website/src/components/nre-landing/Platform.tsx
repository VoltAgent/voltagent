import Link from "@docusaurus/Link";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import CodeBlock from "@theme/CodeBlock";
import { useEffect, useState } from "react";
import { tabsData } from "../feature-showcase/mock-data";

/*
 * "The Platform": the framework + VoltOps pair on light hairline cells, then
 * the product showcase as one inset black panel that owns its own tab bar, so
 * the two halves read as separate blocks. The active tab is the mint fill.
 */

const FRAMEWORK_FEATURES = ["Memory", "RAG", "Guardrails", "Tools", "MCP", "Voice", "Workflow"];
const VOLTOPS_FEATURES = [
  "Observability",
  "Automation",
  "Deployment",
  "Evals",
  "Guardrails",
  "Prompts",
];

export function Platform() {
  const [activeId, setActiveId] = useState(tabsData[0].id);
  const [codeTab, setCodeTab] = useState<"trigger" | "action">("trigger");
  const tab = tabsData.find((t) => t.id === activeId) ?? tabsData[0];

  useEffect(() => {
    for (const t of tabsData) {
      if (t.image) {
        const img = new Image();
        img.src = t.image;
      }
    }
  }, []);

  const rawCode =
    tab.triggerCode && tab.actionCode
      ? codeTab === "trigger"
        ? tab.triggerCode
        : tab.actionCode
      : tab.code;
  const code = tab.fullImage ? undefined : rawCode;

  const hasCodeTabs = Boolean(tab.triggerCode && tab.actionCode);

  return (
    <section className="nre-platform">
      <div className="nre-platform__head">
        <p className="nre-kicker">The platform</p>
      </div>

      <div className="nre-split">
        <div className="nre-cell nre-platform__product">
          <div className="nre-platform__title-row">
            <h2 className="nre-heading-md">Core Framework</h2>
            <span className="nre-tag">Open source</span>
          </div>
          <p className="nre-body-lg nre-muted">
            Build agents with open-source TypeScript framework.
          </p>
          <ul className="nre-platform__features">
            {FRAMEWORK_FEATURES.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <div className="nre-cell nre-platform__product">
          <div className="nre-platform__title-row">
            <h2 className="nre-heading-md">VoltOps Console</h2>
            <span className="nre-tag">Cloud</span>
            <span className="nre-tag">Self-hosted</span>
          </div>
          <p className="nre-body-lg nre-muted">
            Automate, debug, and deploy your agents with console.
          </p>
          <ul className="nre-platform__features">
            {VOLTOPS_FEATURES.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="nre-band nre-band--bleed">
        <div className="nre-showcase">
          <div className="nre-tabs nre-tabs--dark" role="tablist" aria-label="Platform features">
            {tabsData.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={t.id === activeId}
                className={`nre-tab${t.id === activeId ? " is-active" : ""}`}
                onClick={() => {
                  setActiveId(t.id);
                  setCodeTab("trigger");
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="nre-showcase__grid" role="tabpanel">
            <div className={`nre-showcase__side${code ? "" : " nre-showcase__side--solo"}`}>
              <div className="nre-showcase__side-inner">
                <div className="nre-showcase__intro">
                  <p className="nre-label nre-inverse-muted">{tab.label}</p>
                  <p className={code ? "nre-heading-sm" : "nre-heading-md"}>{tab.footerText}</p>
                  <Link
                    to={tab.docLink ?? "/docs/"}
                    className="nre-btn nre-btn--sm nre-btn--outline-inverse"
                  >
                    Docs <ArrowUpRightIcon width={14} height={14} />
                  </Link>
                </div>
                {code && hasCodeTabs && (
                  <div className="nre-showcase__code-tabs">
                    {(["trigger", "action"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        className={`nre-showcase__code-tab${codeTab === k ? " is-active" : ""}`}
                        onClick={() => setCodeTab(k)}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                )}
                {code && (
                  <div className="nre-showcase__code-body nre-codeblock">
                    <CodeBlock language="typescript">{code}</CodeBlock>
                  </div>
                )}
              </div>
            </div>
            <div className="nre-showcase__media">
              <img src={tab.image} alt={`${tab.label} in VoltAgent`} loading="lazy" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
