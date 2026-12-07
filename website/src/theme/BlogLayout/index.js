import { BlogShell } from "@site/src/components/nre-landing/BlogChrome";
import React from "react";

/*
 * Every blog route renders inside the DESIGN.md shell: the nre nav, one page
 * sheet and the shared footer. `cta` adds the closing band (list pages).
 * `sidebar` and `toc` belong to the stock blog layout and are not drawn here:
 * the post page places its own table of contents beside the article.
 */
export default function BlogLayout({ sidebar: _sidebar, toc: _toc, children, ...shellProps }) {
  return <BlogShell {...shellProps}>{children}</BlogShell>;
}
