import type React from "react";

interface StepSectionProps {
  stepNumber: number;
  title: string;
  children: React.ReactNode;
}

/** A numbered step: black index square and title on the left, content on the right. */
export default function StepSection({
  stepNumber,
  title,
  children,
}: StepSectionProps): JSX.Element {
  return (
    <div className="step-section nd-step">
      <div className="nd-step__head">
        <span className="nd-step__index">{String(stepNumber).padStart(2, "0")}</span>
        <p className="nd-step__title">{title}</p>
      </div>
      <div className="nd-step__body">{children}</div>
    </div>
  );
}
