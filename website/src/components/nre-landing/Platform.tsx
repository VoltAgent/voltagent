import Link from "@docusaurus/Link";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import CodeBlock from "@theme/CodeBlock";
import { useEffect, useState } from "react";
import { tabsData } from "../feature-showcase/mock-data";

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

      <div className="nre-band">
        <div className="nre-showcase">
          <div className="nre-tabs" role="tablist" aria-label="Platform features">
            {tabsData.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={t.id === activeId}
                className={`nre-tab${t.id === activeId ? " is-active" : ""}`}
                onClick={(event) => {
                  event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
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
                  <div className="nre-showcase__header">
                    <p className="nre-label nre-inverse-muted">{tab.label}</p>
                    <Link
                      to={tab.docLink ?? "/docs/"}
                      className="nre-showcase__docs"
                      aria-label={`${tab.label} docs`}
                    >
                      Docs <ArrowUpRightIcon width={14} height={14} aria-hidden="true" />
                    </Link>
                  </div>
                  <p className={code ? "nre-heading-sm" : "nre-heading-md"}>{tab.footerText}</p>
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
                  <div
                    key={`${tab.id}-${codeTab}`}
                    className="nre-showcase__code-body nre-codeblock"
                  >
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
