import Link from "@docusaurus/Link";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import CodeBlock from "@theme/CodeBlock";
import { useState } from "react";
import { tabsData } from "../feature-showcase/mock-data";

import { ProductPreview } from "./ProductPreview";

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
            Define agents, tools, and workflows in TypeScript.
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
            Inspect runs, compare results, and deploy your agents.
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
                id={`feature-${t.id}`}
                aria-controls="feature-panel"
                tabIndex={t.id === activeId ? 0 : -1}
                onKeyDown={(event) => {
                  const tabs = event.currentTarget.parentElement?.querySelectorAll("button");
                  if (!tabs) return;
                  const index = tabsData.indexOf(t);
                  const next = (
                    {
                      ArrowRight: (index + 1) % tabs.length,
                      ArrowLeft: (index + tabs.length - 1) % tabs.length,
                      Home: 0,
                      End: tabs.length - 1,
                    } as Record<string, number>
                  )[event.key];
                  if (typeof next !== "number") return;
                  event.preventDefault();
                  tabs[next].focus({ preventScroll: true });
                  tabs[next].click();
                }}
                aria-selected={t.id === activeId}
                className={`nre-tab${t.id === activeId ? " is-active" : ""}`}
                onClick={(event) => {
                  const button = event.currentTarget;
                  const strip = button.parentElement;
                  if (strip && strip.scrollWidth > strip.clientWidth) {
                    const bounds = strip.getBoundingClientRect();
                    const rect = button.getBoundingClientRect();
                    const left = Math.min(0, rect.left - bounds.left);
                    const right = Math.max(0, rect.right - bounds.right);
                    strip.scrollBy({ left: left + right });
                  }
                  if (activeId === t.id) return;
                  setActiveId(t.id);
                  setCodeTab("trigger");
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div
            className="nre-showcase__grid"
            role="tabpanel"
            id="feature-panel"
            aria-labelledby={`feature-${tab.id}`}
          >
            <div className={`nre-showcase__side${code ? "" : " nre-showcase__side--solo"}`}>
              <div className="nre-showcase__side-inner" key={tab.id}>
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
                        aria-pressed={codeTab === k}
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
            <ProductPreview tab={tab} />
          </div>
        </div>
      </div>
    </section>
  );
}
