import Link from "@docusaurus/Link";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import Layout from "@theme/Layout";
import confetti from "canvas-confetti";
import { useEffect, useState } from "react";
import { LinkedInLogo } from "../../../static/img/logos/linkedin";
import { XLogo } from "../../../static/img/logos/x";
import { CtaBand, Footer, NreHeadAssets, NreShell } from "./Chrome";
import "./about.css";

/*
 * About page in the DESIGN.md system: the story as a split, then the team,
 * the angel investors, the GitHub contributors and the recent supporters as
 * hairline grids. Same copy and data sources as the previous page.
 */

type Contributor = { login: string; avatar_url: string; html_url: string; contributions: number };
type Stargazer = { login: string; avatar_url: string };
type Person = { name: string; role: string; photo: string; linkedin?: string; x?: string };

const SUDO_CODE = ["s", "u", "d", "o"];
const TEAM_CDN = "https://cdn.voltagent.dev/website/team";

const TEAM: Person[] = [
  {
    name: "Omer Aplak",
    role: "CEO",
    photo: `${TEAM_CDN}/omer.jpeg`,
    linkedin: "https://www.linkedin.com/in/omer-aplak-14b87099/",
    x: "https://x.com/omerfarukaplak/",
  },
  {
    name: "Necati Ozmen",
    role: "CMO",
    photo: `${TEAM_CDN}/necati.png`,
    linkedin: "https://www.linkedin.com/in/necatiozmen/",
    x: "https://x.com/necatiozmen3/",
  },
];

const ANGELS: Person[] = [
  {
    name: "Emre Baran",
    role: "Co-Founder & CEO at Cerbos",
    photo: `${TEAM_CDN}/emre.jpeg`,
    linkedin: "https://www.linkedin.com/in/emrebaran/",
    x: "https://x.com/emre/",
  },
  {
    name: "Umur Cubukcu",
    role: "Co-Founder at Ubicloud",
    photo: `${TEAM_CDN}/umur.jpeg`,
    linkedin: "https://www.linkedin.com/in/umurc/",
    x: "https://x.com/umurc/",
  },
  {
    name: "Berkay Mollamustafaoglu",
    role: "CEO at Actioner",
    photo: `${TEAM_CDN}/berkay.jpeg`,
    linkedin: "https://www.linkedin.com/in/berkay/",
  },
];

const STORY = [
  "We're developers, like you, and we started this project based on our own experiences. We've built over 15 open-source projects before this, and each one taught us something new. Our biggest project, Refine, showed us how powerful working with a community can be. During our time building Refine - one of us as co-founder and CTO, the other as Growth Lead - we saw amazing things happen when the community came together. That experience changed us, and we're incredibly thankful to everyone in the Refine community.",
  "Now, we're starting something new and exciting: VoltAgent. We know AI development can often feel like working with a confusing \"black box,\" regardless of the language. However, the AI ecosystem is heavily dominated by Python, which has more mature tools and established practices. We felt this left JavaScript developers without adequate solutions. That's why we're building VoltAgent: to bring better clarity and best practices specifically to the JavaScript AI world.",
  "We looked into No-Code tools too. Their visual approach to making AI less complex was interesting. Building workflows visually was neat and made things easier to understand. However, we quickly ran into problems: we felt locked in and couldn't customize things the way we wanted. We realized we needed the flexibility of code, but also the clear view that visual tools provided.",
  "And that's why VoltAgent exists. We're creating the tool we always wanted, one that combines the great developer experience you get with code, and the easy-to-understand insights from No-Code tools. Our goal is to make AI development easier, clearer, and more powerful, and we want to build it together with the community. We're just getting started and we're excited to have you join us.",
  "Thanks to all the amazing tools in the AI development and observability ecosystem that inspired us.",
];

const FUN_FACTS = `[1] First VoltAgent prototype was sketched on a coffee shop napkin ☕️
[2] Debugging LLM hallucinations took way more coffee than expected...
[3] We argued for 3 days straight about visualizing agent state 🤔
[4] Our internal Slack bot crashed parsing a 50-level nested JSON response
[5] We almost named the project 'JSAgentFlow' (good call changing it!)
[6] Most complex test agent had 12 interconnected nodes 🤯
[7] The 'aha!' moment for observability came during a late-night debugging session 🔥
[8] Lines of JS code written for VoltAgent: Still counting... and refactoring!
[9] Favorite team debugging snack: Probably gummy bears 🐻
[10] We truly believe JS deserves first-class AI tooling! 🚀`;

const BENCHMARK = `┌────────────────────┬───────────────┬──────────────┐
│ Metric             │ Manual JS     │ VoltAgent    │
├────────────────────┼───────────────┼──────────────┤
│ Agent Setup Time   │    ~4 hours   │   ~15 mins   │
│ Debugging Time     │   ??? hours   │   ~30 mins   │
│ Observability      │ Low (console) │  High (UI)   │
│ State Mgmt Lines   │    200+ LoC   │    ~20 LoC   │
│ Iteration Speed    │      Slow     │     Fast     │
└────────────────────┴───────────────┴──────────────┘`;

function PersonCell({ person }: { person: Person }) {
  return (
    <div className="nre-person">
      <img className="nre-person__photo" src={person.photo} alt={person.name} loading="lazy" />
      <div className="nre-person__body">
        <h3 className="nre-heading-sm">{person.name}</h3>
        <p className="nre-body-md nre-muted">{person.role}</p>
        <div className="nre-person__links">
          {person.linkedin && (
            <a
              href={person.linkedin}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label="LinkedIn Profile"
            >
              <LinkedInLogo />
            </a>
          )}
          {person.x && (
            <a
              href={person.x}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label="Twitter Profile"
            >
              <XLogo />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function EasterEgg({ onClose }: { onClose: () => void }) {
  return (
    <dialog
      className="nre-egg"
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      open
    >
      <div className="nre-egg__panel">
        <h3 className="nre-heading-sm nre-egg__title">VoltAgent Insights ✨</h3>
        <div className="nre-egg__body">
          <p className="nre-label nre-inverse-muted">Did you know?</p>
          <pre>{FUN_FACTS}</pre>
          <p className="nre-label nre-inverse-muted">Agent Development Benchmark (Conceptual):</p>
          <pre>{BENCHMARK}</pre>
          <p className="nre-body-md nre-inverse-muted">
            VoltAgent aims to bring this level of clarity and speed to your AI projects!
          </p>
        </div>
        <p className="nre-label nre-inverse-muted nre-egg__hint">
          Press ESC or click outside to close
        </p>
      </div>
    </dialog>
  );
}

export function AboutPage() {
  const [, setKeys] = useState<string[]>([]);
  const [showEasterEgg, setShowEasterEgg] = useState(false);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [stars, setStars] = useState<number>(0);
  const [recentStargazers, setRecentStargazers] = useState<Stargazer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      setKeys((prevKeys) => {
        const updatedKeys = [...prevKeys, key].slice(-SUDO_CODE.length);
        if (updatedKeys.join("") === SUDO_CODE.join("")) {
          setShowEasterEgg(true);
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
          setTimeout(() => setShowEasterEgg(false), 60000);
        }
        return updatedKeys;
      });
    };

    const fetchData = async () => {
      setLoading(true);
      try {
        const [contributorsResponse, loveResponse] = await Promise.all([
          fetch("https://love.voltagent.dev/api/contributors"),
          fetch("https://love.voltagent.dev/api/love"),
        ]);
        const contributorsData = await contributorsResponse.json();
        const loveData = await loveResponse.json();
        setContributors(contributorsData.contributors);
        setStars(loveData.stars);
        setRecentStargazers(loveData.recent_stargazers);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <NreHeadAssets />
      <Layout title="Why we built VoltAgent?" description="VoltAgent About us">
        <main className="flex-1">
          <NreShell>
            <div className="nre-page">
              <section className="nre-story">
                <div className="nre-story__head">
                  <p className="nre-kicker">About us</p>
                  <h1 className="nre-display-lg">Why We Built VoltAgent</h1>
                  <p className="nre-body-lg nre-muted nre-story__lead">
                    Simplifying AI in the JavaScript ecosystem.
                  </p>
                </div>
                <div className="nre-story__text">
                  {STORY.map((paragraph) => (
                    <p key={paragraph.slice(0, 24)} className="nre-body-lg">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>

              <section>
                <div className="nre-bar">
                  <p className="nre-kicker">Team</p>
                </div>
                <div className="nre-people nre-people--2">
                  {TEAM.map((person) => (
                    <PersonCell key={person.name} person={person} />
                  ))}
                </div>
              </section>

              <section>
                <div className="nre-bar">
                  <p className="nre-kicker">Angel Investors</p>
                </div>
                <div className="nre-people nre-people--3">
                  {ANGELS.map((person) => (
                    <PersonCell key={person.name} person={person} />
                  ))}
                </div>
              </section>

              <section>
                <div className="nre-bar nre-bar--split">
                  <p className="nre-kicker">GitHub Contributors</p>
                  <div className="nre-bar__side">
                    <p className="nre-body-lg nre-muted">
                      Thanks to all the community developers who help us to improve VoltAgent!
                    </p>
                    <Link
                      to="https://voltagent.dev/docs/community/contributing/"
                      className="nre-btn nre-btn--dark nre-btn--sm"
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                    >
                      How to contribute?
                      <ArrowUpRightIcon strokeWidth={1.5} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
                <div className="nre-avatars">
                  {loading
                    ? Array.from({ length: 14 }, (_, i) => `contributor-${i}`).map((key) => (
                        <div key={key} className="nre-avatar nre-avatar--loading">
                          <span className="nre-avatar__img" />
                          <span className="nre-avatar__line" />
                        </div>
                      ))
                    : contributors?.map((contributor) => (
                        <a
                          key={contributor.login}
                          href={contributor.html_url}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="nre-avatar"
                        >
                          <img
                            className="nre-avatar__img"
                            src={contributor.avatar_url}
                            alt={contributor.login}
                            loading="lazy"
                          />
                          <span className="nre-avatar__name">{contributor.login}</span>
                        </a>
                      ))}
                </div>
              </section>

              <section>
                <div className="nre-bar nre-bar--split">
                  <p className="nre-kicker">Supporters</p>
                  <div className="nre-bar__side">
                    <p className="nre-body-lg nre-muted">
                      <span className="nre-supporters__count">{loading ? "..." : stars}</span>{" "}
                      GitHub stars and growing! Recent supporters:
                    </p>
                    <Link
                      to="https://github.com/VoltAgent/voltagent/"
                      className="nre-btn nre-btn--dark nre-btn--sm"
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                    >
                      How to support? Star us on GitHub
                      <ArrowUpRightIcon strokeWidth={1.5} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
                <div className="nre-avatars nre-avatars--compact">
                  {loading ? (
                    Array.from({ length: 10 }, (_, i) => `stargazer-${i}`).map((key) => (
                      <div key={key} className="nre-avatar nre-avatar--loading">
                        <span className="nre-avatar__img" />
                      </div>
                    ))
                  ) : (
                    <>
                      {recentStargazers?.slice(0, 9).map((stargazer) => (
                        <a
                          key={stargazer.login}
                          href={`https://github.com/${stargazer.login}`}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="nre-avatar"
                          aria-label={stargazer.login}
                        >
                          <img
                            className="nre-avatar__img"
                            src={stargazer.avatar_url}
                            alt={stargazer.login}
                            loading="lazy"
                          />
                        </a>
                      ))}
                      <a
                        href="https://github.com/VoltAgent/voltagent/stargazers"
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="nre-avatar"
                      >
                        <span className="nre-avatar__img nre-avatar__more">
                          +{stars - (recentStargazers?.slice(0, 9).length ?? 0)}
                        </span>
                      </a>
                    </>
                  )}
                </div>
              </section>

              <div className="nre-signoff">
                <p className="nre-body-md">VoltAgent Team</p>
                <p className="nre-signoff__hint">Permission denied? Try sudo...</p>
              </div>

              <CtaBand />
              <Footer />
            </div>
            {showEasterEgg && <EasterEgg onClose={() => setShowEasterEgg(false)} />}
          </NreShell>
        </main>
      </Layout>
    </>
  );
}
