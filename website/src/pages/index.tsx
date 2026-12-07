import Head from "@docusaurus/Head";
import Layout from "@theme/Layout";

import { NreLanding } from "../components/nre-landing";

/**
 * Home page restyled from DESIGN.md (light hairline-grid system).
 * The previous dark landing components are untouched in src/components
 * and can be restored from git history of this file.
 */
export default function Home(): JSX.Element {
  const title = "VoltAgent - Open Source TypeScript AI Agent Framework";
  const description = "VoltAgent is an observability-first TypeScript AI Agent framework.";

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta property="og:title" content={title} />
        <meta name="description" content={description} />
        <meta property="og:description" content={description} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300;400&display=swap"
        />
        <style>{`
          html,
          body,
          #__docusaurus,
          .main-wrapper {
            background-color: #efeeea !important;
          }
          .main-wrapper {
            max-width: 100% !important;
          }
        `}</style>
      </Head>
      <Layout>
        <main className="flex-1">
          <NreLanding />
        </main>
      </Layout>
    </>
  );
}
