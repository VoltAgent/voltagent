import { ProductPage } from "../../components/nre-landing/ProductPage";
import { PRODUCTS } from "../../components/nre-landing/products";

/* Drawn in the DESIGN.md system; the copy lives in nre-landing/products.ts. */
export default function DeploymentPage(): JSX.Element {
  return <ProductPage product={PRODUCTS.deployment} />;
}
