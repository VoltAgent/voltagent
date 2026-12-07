import { BoltIcon } from "@heroicons/react/24/outline";
import type React from "react";

interface SectionDividerProps {
  children: React.ReactNode;
}

/** A stone note that marks a milestone between steps. */
export default function SectionDivider({ children }: SectionDividerProps) {
  return (
    <div className="section-divider nd-note">
      <BoltIcon className="nd-note__icon" strokeWidth={1.2} aria-hidden="true" />
      <span className="nd-note__text">{children}</span>
    </div>
  );
}
