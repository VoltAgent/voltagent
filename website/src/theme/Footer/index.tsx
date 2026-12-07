import { useLocation } from "@docusaurus/router";
import React from "react";
import { Footer as CustomFooter } from "../../components/footer";

export default function Footer(): JSX.Element | null {
  const location = useLocation();
  // The home page renders its own footer (src/components/nre-landing)
  if (location.pathname === "/") {
    return null;
  }
  return <CustomFooter />;
}
