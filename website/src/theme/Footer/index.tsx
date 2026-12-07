import { useLocation } from "@docusaurus/router";
import React from "react";
import { Footer as CustomFooter } from "../../components/footer";
import { Footer as NreFooter } from "../../components/nre-landing/Chrome";
import { isDocsRoute, isNreRoute } from "../../components/nre-landing/routes";

export default function Footer(): JSX.Element | null {
  const location = useLocation();
  // Pages in the new design render their own footer (src/components/nre-landing)
  if (isNreRoute(location.pathname)) {
    return null;
  }
  // Docs get the same footer, drawn under the docs layout
  if (isDocsRoute(location.pathname)) {
    return (
      <div className="nre nre-docs-footer">
        <NreFooter />
      </div>
    );
  }
  return <CustomFooter />;
}
