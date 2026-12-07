import Link from "@docusaurus/Link";
import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import type React from "react";
import { getTutorialStep } from "./tutorialSteps";

interface TutorialNavigationProps {
  prevStepUrl?: string;
  nextStepUrl?: string;
}

/*
 * Previous / next at the foot of a lesson: two cells sharing a hairline. The
 * next step is the black cell; a missing side stays an empty canvas cell so
 * the other keeps its half.
 */
export const TutorialNavigation: React.FC<TutorialNavigationProps> = ({
  prevStepUrl,
  nextStepUrl,
}) => {
  if (!prevStepUrl && !nextStepUrl) return null;
  const prev = getTutorialStep(prevStepUrl);
  const next = getTutorialStep(nextStepUrl);

  return (
    <nav className="nre-tut-pager" aria-label="Lesson navigation">
      {prevStepUrl ? (
        <Link to={prevStepUrl} className="nre-tut-pager__link nre-tut-pager__link--prev">
          <ArrowLeftIcon strokeWidth={1.2} aria-hidden="true" />
          <span className="nre-tut-pager__text">
            <span className="nre-label nre-muted">Previous</span>
            {prev && (
              <span className="nre-heading-sm">
                {prev.number}. {prev.title}
              </span>
            )}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {nextStepUrl ? (
        <Link to={nextStepUrl} className="nre-tut-pager__link nre-tut-pager__link--next">
          <span className="nre-tut-pager__text">
            <span className="nre-label">Next Step</span>
            {next && (
              <span className="nre-heading-sm">
                {next.number}. {next.title}
              </span>
            )}
          </span>
          <ArrowRightIcon strokeWidth={1.2} aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
};
