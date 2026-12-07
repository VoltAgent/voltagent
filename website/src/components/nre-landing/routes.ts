/*
 * Pages drawn in the DESIGN.md system. They render their own nav and footer
 * (src/components/nre-landing), so the theme Navbar and Footer step aside.
 */
const NRE_PATHS = [
  "/",
  "/voltops-llm-observability",
  "/voltops/actions-triggers",
  "/voltops/evals",
  "/voltops/prompt-management",
  "/voltops/deployment",
  "/voltops/rag",
  "/pricing",
  "/about",
  "/launch-week-november-25",
];

/** Sections where every page under the prefix is drawn in the system. */
const NRE_PREFIXES = ["/use-cases/", "/tutorial/", "/blog/"];

export function isNreRoute(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (NRE_PATHS.includes(path)) return true;
  return NRE_PREFIXES.some((prefix) => `${path}/`.startsWith(prefix));
}

const DOCS_SEGMENTS = [
  "/docs",
  "/models-docs",
  "/observability-docs",
  "/evaluation-docs",
  "/prompt-engineering-docs",
  "/deployment-docs",
  "/actions-triggers-docs",
];

/** Docs pages keep their own nav bar but share the footer of the new design. */
export function isDocsRoute(pathname: string): boolean {
  return (
    DOCS_SEGMENTS.some((segment) => pathname.includes(segment)) ||
    pathname.startsWith("/recipes-and-guides/")
  );
}
