import { CheckIcon, PlusIcon } from "@heroicons/react/24/outline";
import Layout from "@theme/Layout";
import { Fragment, useState } from "react";
import { GitHubLogo } from "../../../static/img/logos/github";
import PricingCalculatorModal from "../console/PricingCalculatorModal";
import { CtaBand, Footer, NreHeadAssets, NreShell } from "./Chrome";
import { Faq } from "./ProductPage";
import { SectionHead } from "./SectionHead";
import {
  COMPARISON_FEATURES,
  COMPARISON_PLANS,
  type ComparisonValue,
  PLATFORM_PRODUCTS,
  PRICING_FAQ,
  PRICING_FAQ_HEAD,
  PRICING_HERO,
  PRICING_META,
  PRICING_TIERS,
  type PricingTier,
} from "./pricing-data";
import "./pricing.css";

/*
 * Pricing page in the DESIGN.md system: the black hero card beside the two
 * halves of the platform, the plans as a hairline grid with the recommended
 * plan in black, the comparison as a hairline table, the FAQ, then the closing
 * band and footer shared with the home page.
 */

function PricingHero() {
  return (
    <section className="nre-hero">
      <div className="nre-hero__inner nre-pricing-hero">
        <div className="nre-hero-card">
          <p className="nre-label nre-hero-card__kicker">Pricing</p>
          <h1 className="nre-display-lg">{PRICING_HERO.headline}</h1>
          <hr className="nre-hero-card__rule" />
          <p className="nre-body-lg nre-inverse-muted">{PRICING_HERO.lead}</p>
        </div>

        <div className="nre-pricing-platform">
          <p className="nre-label nre-muted nre-pricing-platform__label">The Platform</p>
          {PLATFORM_PRODUCTS.map((product, i) => (
            <Fragment key={product.name}>
              {i > 0 && (
                <div className="nre-pricing-platform__plus" aria-hidden="true">
                  <span>
                    <PlusIcon strokeWidth={1} />
                  </span>
                </div>
              )}
              <div className="nre-pricing-product">
                <div className="nre-pricing-product__body">
                  <div className="nre-platform__title-row">
                    <h2 className="nre-heading-md">{product.name}</h2>
                    {product.tags.map((tag) => (
                      <span key={tag} className="nre-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p className="nre-body-lg nre-muted">{product.description}</p>
                </div>
                <div className="nre-pricing-product__foot">
                  <ul className="nre-pricing-product__features">
                    {product.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                  <a
                    href={product.action.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`nre-btn ${
                      product.action.kind === "github" ? "nre-btn--outline" : "nre-btn--dark"
                    }`}
                  >
                    {product.action.kind === "github" && (
                      <GitHubLogo className="nre-pricing-product__glyph" />
                    )}
                    {product.action.label}
                  </a>
                </div>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

function PlanCell({ tier, onCalculate }: { tier: PricingTier; onCalculate: () => void }) {
  const variant = tier.popular
    ? " nre-pricing-plan--featured"
    : tier.wide
      ? " nre-pricing-plan--wide"
      : "";
  const button = tier.popular
    ? "nre-btn--primary"
    : tier.wide
      ? "nre-btn--dark"
      : "nre-btn--outline";
  const note = tier.trial ?? tier.note;

  return (
    <div className={`nre-pricing-plan${variant}`}>
      <div className="nre-pricing-plan__head">
        <h2 className="nre-heading-md">{tier.name}</h2>
        <p className="nre-body-md nre-muted nre-pricing-plan__desc">{tier.description}</p>
        <p className="nre-pricing-plan__price">
          <span className="nre-display-lg">{tier.price}</span>
          {tier.period && <span className="nre-label nre-muted">{tier.period}</span>}
        </p>
        {note && <p className="nre-label nre-muted nre-pricing-plan__note">{note}</p>}
        <div className="nre-pricing-plan__action">
          <a
            href={tier.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`nre-btn ${button}`}
          >
            {tier.buttonText}
          </a>
        </div>
      </div>

      <div className="nre-pricing-plan__body">
        {tier.includesFrom ? (
          <p className="nre-body-md nre-muted">{tier.includesFrom}</p>
        ) : (
          <p className="nre-label nre-muted">INCLUDES:</p>
        )}
        <ul className="nre-pricing-plan__features">
          {tier.features.map((feature) => {
            const text = typeof feature === "string" ? feature : feature.text;
            const subtext = typeof feature === "string" ? undefined : feature.subtext;
            const payAsYouScale = typeof feature !== "string" && feature.hasPayAsYouScale;
            return (
              <li key={text}>
                {payAsYouScale ? (
                  <>
                    {text} +{" "}
                    <button type="button" className="nre-pricing-plan__link" onClick={onCalculate}>
                      Pay-as-you-scale
                    </button>
                  </>
                ) : (
                  text
                )}
                {subtext && <span className="nre-pricing-plan__subtext">{subtext}</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function Plans({ onCalculate }: { onCalculate: () => void }) {
  return (
    <section data-section="voltops-pricing">
      <div className="nre-bar nre-bar--first">
        <p className="nre-kicker">Plans</p>
      </div>
      <div className="nre-pricing-plans">
        {PRICING_TIERS.map((tier) => (
          <PlanCell key={tier.name} tier={tier} onCalculate={onCalculate} />
        ))}
      </div>
    </section>
  );
}

function ComparisonCell({ value }: { value: ComparisonValue }) {
  if (typeof value === "boolean") {
    return value ? (
      <CheckIcon className="nre-pricing-table__check" strokeWidth={1} aria-label="Included" />
    ) : (
      <span className="nre-pricing-table__none">-</span>
    );
  }
  return value === "-" ? <span className="nre-pricing-table__none">-</span> : <>{value}</>;
}

function Comparison() {
  return (
    <section>
      <div className="nre-bar">
        <p className="nre-kicker">Compare plans</p>
      </div>
      <div className="nre-pricing-compare">
        <table className="nre-pricing-table">
          <thead>
            <tr>
              <th scope="col" className="nre-label">
                Features
              </th>
              {COMPARISON_PLANS.map((plan) => (
                <th key={plan.key} scope="col" className="nre-label">
                  {plan.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARISON_FEATURES.map((category) => (
              <Fragment key={category.category}>
                <tr className="nre-pricing-table__category">
                  <th scope="colgroup" colSpan={5} className="nre-label">
                    <span>{category.category}</span>
                  </th>
                </tr>
                {category.features.map((feature) => (
                  <tr key={`${category.category}-${feature.name}`}>
                    <th scope="row">{feature.name}</th>
                    {COMPARISON_PLANS.map((plan) => (
                      <td key={plan.key}>
                        <ComparisonCell value={feature[plan.key]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PricingFaq() {
  return (
    <div className="nre-pricing-faq">
      <SectionHead kicker="F.A.Q" title={PRICING_FAQ_HEAD.title} sub={PRICING_FAQ_HEAD.sub} />
      <Faq items={PRICING_FAQ} />
    </div>
  );
}

export function PricingPage() {
  const [calculatorOpen, setCalculatorOpen] = useState(false);

  return (
    <>
      <NreHeadAssets />
      <Layout title={PRICING_META.title} description={PRICING_META.description}>
        <main className="flex-1">
          <NreShell>
            <PricingHero />
            <div className="nre-page">
              <Plans onCalculate={() => setCalculatorOpen(true)} />
              <Comparison />
              <PricingFaq />
              <CtaBand />
              <Footer />
            </div>
            <PricingCalculatorModal
              isOpen={calculatorOpen}
              onClose={() => setCalculatorOpen(false)}
            />
          </NreShell>
        </main>
      </Layout>
    </>
  );
}
