import { XMarkIcon } from "@heroicons/react/24/outline";
import { type CSSProperties, useEffect, useState } from "react";
import "../nre-landing/nre.css";
import "../nre-landing/pricing.css";

interface PricingCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Plan = "core" | "pro";

const PLANS: Record<
  Plan,
  { name: string; label: string; baseCost: number; includedTraces: number; maxTraces: number }
> = {
  core: {
    name: "Core",
    label: "Core ($50)",
    baseCost: 50,
    includedTraces: 50000,
    maxTraces: 100000,
  },
  pro: {
    name: "Pro",
    label: "Pro ($250)",
    baseCost: 250,
    includedTraces: 250000,
    maxTraces: 500000,
  },
};

/*
 * Trace cost calculator opened from the pricing page. Drawn in the DESIGN.md
 * system: a square canvas sheet ruled by hairlines, black for the selected
 * plan, green for the main action.
 */
const PricingCalculatorModal = ({ isOpen, onClose }: PricingCalculatorModalProps) => {
  const [traceCount, setTraceCount] = useState<number>(10000);
  const [selectedPlan, setSelectedPlan] = useState<Plan>("core");

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const plan = PLANS[selectedPlan];

  const calculateCost = () => {
    const traces = traceCount;

    if (traces <= plan.includedTraces) {
      return {
        baseCost: plan.baseCost,
        overageCost: 0,
        totalCost: plan.baseCost,
        extraTraces: 0,
        includedTraces: plan.includedTraces,
      };
    }

    const extraTraces = traces - plan.includedTraces;
    const overageBlocks = Math.ceil(extraTraces / 5000);
    const overageCost = overageBlocks * 10;

    return {
      baseCost: plan.baseCost,
      overageCost,
      totalCost: plan.baseCost + overageCost,
      extraTraces,
      includedTraces: plan.includedTraces,
    };
  };

  const cost = calculateCost();

  const selectPlan = (next: Plan) => {
    setSelectedPlan(next);
    if (traceCount > PLANS[next].maxTraces) setTraceCount(PLANS[next].maxTraces);
  };

  if (!isOpen) return null;

  const fill = `${(traceCount / plan.maxTraces) * 100}%`;

  return (
    <div className="nre nre-pcalc">
      <button
        type="button"
        className="nre-pcalc__backdrop"
        onClick={onClose}
        aria-label="Close calculator"
        tabIndex={-1}
      />

      <div
        className="nre-pcalc__sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nre-pcalc-title"
      >
        <div className="nre-pcalc__bar">
          <h3 id="nre-pcalc-title" className="nre-heading-sm">
            Pricing Calculator
          </h3>
          <button
            type="button"
            className="nre-pcalc__close"
            onClick={onClose}
            aria-label="Close calculator"
          >
            <XMarkIcon strokeWidth={1} aria-hidden="true" />
          </button>
        </div>

        <div className="nre-pcalc__block">
          <p id="nre-pcalc-plan" className="nre-label nre-muted">
            Select Plan:
          </p>
        </div>
        <div className="nre-tabs nre-pcalc__plans" role="group" aria-labelledby="nre-pcalc-plan">
          {(Object.keys(PLANS) as Plan[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`nre-tab${selectedPlan === key ? " is-active" : ""}`}
              aria-pressed={selectedPlan === key}
              onClick={() => selectPlan(key)}
            >
              {PLANS[key].label}
            </button>
          ))}
        </div>

        <div className="nre-pcalc__block">
          <label htmlFor="trace-slider" className="nre-pcalc__usage">
            <span className="nre-label nre-muted">Monthly trace usage:</span>
            <span className="nre-heading-md">
              {traceCount.toLocaleString()} <span className="nre-body-md nre-muted">traces</span>
            </span>
          </label>
          <input
            id="trace-slider"
            type="range"
            min={0}
            max={plan.maxTraces}
            step={1000}
            value={traceCount}
            onChange={(e) => setTraceCount(Number(e.target.value))}
            className="nre-pcalc__range"
            style={{ "--nre-pcalc-fill": fill } as CSSProperties}
          />
          <div className="nre-pcalc__scale">
            <span>0</span>
            <span>{selectedPlan === "core" ? "100,000+" : "500,000+"}</span>
          </div>
          <p className="nre-pcalc__hint">Slide to adjust your expected monthly trace count</p>
        </div>

        <div className="nre-pcalc__breakdown">
          <h4 className="nre-label nre-muted">Cost Breakdown</h4>
          <dl>
            <div className="nre-pcalc__row">
              <dt>{plan.name} Plan Base</dt>
              <dd>${cost.baseCost}</dd>
            </div>
            <div className="nre-pcalc__row">
              <dt>Included traces</dt>
              <dd>{cost.includedTraces.toLocaleString()}</dd>
            </div>
            {cost.extraTraces > 0 && (
              <>
                <div className="nre-pcalc__row">
                  <dt>Extra traces</dt>
                  <dd>{cost.extraTraces.toLocaleString()}</dd>
                </div>
                <div className="nre-pcalc__row">
                  <dt>Overage cost</dt>
                  <dd>${cost.overageCost}</dd>
                </div>
              </>
            )}
            <div className="nre-pcalc__row nre-pcalc__row--total">
              <dt>Total Monthly Cost</dt>
              <dd className="nre-heading-md">${cost.totalCost}</dd>
            </div>
          </dl>
        </div>

        <p className="nre-pcalc__info">
          <span>Pricing:</span> ${selectedPlan === "core" ? "50" : "250"}/month base + $10 per 5,000
          additional traces
        </p>

        <div className="nre-pcalc__actions">
          <button type="button" className="nre-btn nre-btn--dark" onClick={onClose}>
            Close
          </button>
          <a
            href="https://console.voltagent.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="nre-btn nre-btn--primary"
          >
            Get Started
          </a>
        </div>
      </div>
    </div>
  );
};

export default PricingCalculatorModal;
