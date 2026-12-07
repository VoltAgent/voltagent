import Head from "@docusaurus/Head";
import Link from "@docusaurus/Link";
import { MinusIcon, PlusIcon } from "@heroicons/react/24/outline";
import Layout from "@theme/Layout";
import { useState } from "react";
import { CtaBand, Footer, NreHeadAssets, NreShell } from "./Chrome";
import { PRODUCT_LIST, type Product, type ProductFaq } from "./products";

/*
 * VoltOps product page in the DESIGN.md system: the home hero's black card
 * beside the product screenshot, one split row per feature, an optional FAQ,
 * the other products, then the closing band and footer shared with the home.
 */

function ProductHero({ product }: { product: Product }) {
  return (
    <section className="nre-hero">
      <div className="nre-hero__inner nre-phero">
        <div className="nre-hero-card">
          <p className="nre-label nre-hero-card__kicker">{product.label}</p>
          <h1 className="nre-display-lg">{product.headline}</h1>
          <hr className="nre-hero-card__rule" />
          <p className="nre-body-lg nre-inverse-muted nre-hero-card__lead">{product.lead}</p>
          <div className="nre-btn-row">
            <Link to={product.primary.href} className="nre-btn nre-btn--primary">
              {product.primary.label}
            </Link>
            <Link to={product.secondary.href} className="nre-btn nre-btn--outline-inverse">
              {product.secondary.label}
            </Link>
          </div>
        </div>
        <div className="nre-phero__shot">
          <img src={product.hero.src} alt={product.hero.alt} />
        </div>
      </div>
    </section>
  );
}

function Features({ product }: { product: Product }) {
  return (
    <section>
      <div className="nre-bar nre-bar--first">
        <p className="nre-kicker">Features</p>
      </div>
      {product.features.map((feature, i) => (
        <div key={feature.title} className={`nre-frow${i % 2 === 1 ? " nre-frow--flip" : ""}`}>
          <div className="nre-frow__text">
            <span className="nre-frow__index">{String(i + 1).padStart(2, "0")}</span>
            <h2 className="nre-heading-lg">{feature.title}</h2>
            <p className="nre-body-lg nre-muted nre-frow__body">{feature.description}</p>
          </div>
          <div className="nre-frow__shot">
            <img src={feature.image} alt={feature.title} loading="lazy" />
          </div>
        </div>
      ))}
    </section>
  );
}

export function Faq({ items }: { items: ProductFaq[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section>
      <div className="nre-bar">
        <p className="nre-kicker">F.A.Q</p>
      </div>
      <div className="nre-faq">
        {items.map((item, i) => {
          const isOpen = open === i;
          const Icon = isOpen ? MinusIcon : PlusIcon;
          return (
            <div key={item.question} className="nre-faq__item">
              <button
                type="button"
                className="nre-faq__question"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span className="nre-heading-sm">{item.question}</span>
                <Icon strokeWidth={1} aria-hidden="true" />
              </button>
              {isOpen && <p className="nre-body-md nre-muted nre-faq__answer">{item.answer}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function MoreProducts({ current }: { current: Product }) {
  const others = PRODUCT_LIST.filter((p) => p.to !== current.to);
  return (
    <section>
      <div className="nre-bar">
        <p className="nre-kicker">More in VoltOps</p>
      </div>
      <div className="nre-pgrid">
        {others.map(({ to, name, summary, Icon }) => (
          <Link key={to} to={to} className="nre-pgrid__cell">
            <Icon className="nre-icon-line" strokeWidth={1} aria-hidden="true" />
            <h3 className="nre-heading-sm">{name}</h3>
            <p className="nre-body-md nre-muted">{summary}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ProductPage({ product }: { product: Product }) {
  const { title, description } = product.meta;
  return (
    <>
      <Head>
        <title>{`${title} | VoltAgent`}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
      </Head>
      <NreHeadAssets />
      <Layout>
        <main className="flex-1">
          <NreShell>
            <ProductHero product={product} />
            <div className="nre-page">
              <Features product={product} />
              {product.faq && <Faq items={product.faq} />}
              <MoreProducts current={product} />
              <CtaBand />
              <Footer />
            </div>
          </NreShell>
        </main>
      </Layout>
    </>
  );
}
