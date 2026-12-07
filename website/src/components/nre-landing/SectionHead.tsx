import type React from "react";

/* Shared section header: kicker + heading on the left, supporting line on the right. */
export function SectionHead({
  kicker,
  title,
  sub,
  children,
}: {
  kicker: string;
  title: string;
  sub?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="nre-section-head">
      <div>
        <p className="nre-kicker nre-section-head__kicker">{kicker}</p>
        <h2 className="nre-heading-lg">{title}</h2>
      </div>
      {(sub || children) && (
        <div className="nre-section-head__side">
          {sub && <p className="nre-body-lg nre-muted">{sub}</p>}
          {children}
        </div>
      )}
    </header>
  );
}
