import Link from "@docusaurus/Link";
import type React from "react";
import { tutorialSteps } from "./tutorialSteps";

interface TutorialNavbarProps {
  currentStep: number;
  totalSteps: number;
}

/*
 * The tutorial's step bar: a hairline tab bar that sits under the site nav.
 * The current step is the black tab, and an ink rule along the bottom edge
 * shows how far through the tutorial the reader is.
 */
export const TutorialNavbar: React.FC<TutorialNavbarProps> = ({ currentStep, totalSteps }) => {
  const percent = Math.round((currentStep / totalSteps) * 100);

  return (
    <nav className="nre-tut-bar" aria-label="Tutorial steps">
      <p className="nre-label nre-tut-bar__meta">
        Step {currentStep} of {totalSteps}
      </p>
      <div className="nre-tut-bar__tabs">
        {tutorialSteps.map((step) => (
          <Link
            key={step.number}
            to={step.url}
            className={`nre-tut-tab${step.number === currentStep ? " is-active" : ""}`}
            aria-current={step.number === currentStep ? "step" : undefined}
            aria-label={`${step.number}. ${step.title}`}
          >
            <span>{step.number}.</span>
            <span className="nre-tut-tab__title">{step.title}</span>
          </Link>
        ))}
      </div>
      <p className="nre-label nre-tut-bar__pct">{percent}%</p>
      <Link to="/docs" className="nre-label nre-tut-bar__exit">
        Exit Tutorial
      </Link>
      <span className="nre-tut-bar__progress" style={{ width: `${percent}%` }} />
    </nav>
  );
};
