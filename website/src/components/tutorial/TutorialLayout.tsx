import Head from "@docusaurus/Head";
import Layout from "@theme/Layout";
import type React from "react";
import { Footer, NreHeadAssets, NreShell } from "../nre-landing/Chrome";
import "../nre-landing/nre.css";
import "../nre-landing/tutorial.css";
import { TutorialNavbar } from "./TutorialNavbar";
import { TutorialNavigation } from "./TutorialNavigation";

interface TutorialLayoutProps {
  children: React.ReactNode;
  currentStep: number;
  totalSteps: number;
  stepTitle: string;
  stepDescription: string;
  nextStepUrl?: string;
  prevStepUrl?: string;
  hideHeader?: boolean;
  /** The lesson video, shown beside the title card. */
  video?: { src: string; title: string };
}

/*
 * A tutorial lesson in the DESIGN.md system: the site nav, the step bar, a
 * hero with the lesson title on the black card beside its video, the lesson
 * sections on the page sheet, previous / next, then the shared footer.
 */
export const TutorialLayout: React.FC<TutorialLayoutProps> = ({
  children,
  currentStep,
  totalSteps,
  stepTitle,
  stepDescription,
  nextStepUrl,
  prevStepUrl,
  hideHeader = false,
  video,
}) => {
  return (
    <>
      <NreHeadAssets />
      <Layout>
        <Head>
          <title>{`${stepTitle} - VoltAgent Tutorial`}</title>
          <meta name="description" content={stepDescription} />
        </Head>
        <main className="flex-1">
          <NreShell>
            <TutorialNavbar currentStep={currentStep} totalSteps={totalSteps} />
            {!hideHeader && (
              <section className="nre-hero">
                <div
                  className={`nre-hero__inner nre-tut-hero${video ? "" : " nre-tut-hero--solo"}`}
                >
                  <div className="nre-hero-card">
                    <p className="nre-label nre-hero-card__kicker">
                      Step {currentStep} of {totalSteps}
                    </p>
                    <h1 className="nre-heading-lg">{stepTitle}</h1>
                    <hr className="nre-hero-card__rule" />
                    <p className="nre-body-lg nre-inverse-muted nre-hero-card__lead">
                      {stepDescription}
                    </p>
                  </div>
                  {video && (
                    <div className="nre-tut-hero__video">
                      <iframe
                        src={video.src}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}
                </div>
              </section>
            )}
            <div className="nre-page">
              <div className="nre-tut-body">{children}</div>
              <TutorialNavigation prevStepUrl={prevStepUrl} nextStepUrl={nextStepUrl} />
              <Footer />
            </div>
          </NreShell>
        </main>
      </Layout>
    </>
  );
};
