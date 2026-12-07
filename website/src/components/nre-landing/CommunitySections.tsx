import Link from "@docusaurus/Link";
import {
  ArrowUpRightIcon,
  DocumentTextIcon,
  PlayIcon,
  StarIcon,
} from "@heroicons/react/24/outline";
// @ts-ignore generated at build time by plugins/fetch-tweets.js
import tweetsData from "@site/.docusaurus/fetch-tweets-plugin/default/tweets.json";
import {
  AhrefLogo,
  AirtableLogo,
  AnthropicLogo,
  AsanaLogo,
  DropboxLogo,
  FigmaLogo,
  GitHubLogo,
  GmailLogo,
  GoogleCalendarLogo,
  GoogleDriveLogo,
  GoogleSheetsLogo,
  HubspotLogo,
  IntercomLogo,
  JiraLogo,
  MailchimpLogo,
  MicrosoftTeamsLogo,
  MixpanelLogo,
  NotionLogo,
  OneDriveLogo,
  SalesforceLogo,
  SendgridLogo,
  SentryLogo,
  SlackLogo,
  SnowflakeLogo,
  StripeLogo,
  SupabaseLogo,
  TrelloLogo,
  YouTubeLogo,
  ZendeskLogo,
} from "@site/static/img/logos";
import { DiscordLogo } from "@site/static/img/logos/discord";
import { LinkedInLogo } from "@site/static/img/logos/linkedin";
import { OpenAILogo } from "@site/static/img/logos/openai";
import { XLogo } from "@site/static/img/logos/x";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useGitHubStars } from "../../contexts/GitHubStarsContext";
import {
  articles,
  discordMessages,
  linkedInMessages,
  linkedInPosts,
  testimonialTweetIds,
} from "../testimonials/data";
import { SectionHead } from "./SectionHead";

/*
 * Community sections of the previous landing page (testimonials, integrations,
 * sponsors, "Join the movement") with the same content, restyled as hairline
 * cells and marquee rows.
 */

type LogoType = React.ComponentType<{ className?: string }>;

/* ------------------------------------------------------------------ */
/* Marquee                                                             */
/* ------------------------------------------------------------------ */

function Marquee({
  children,
  reverse,
  seconds,
}: {
  children: React.ReactNode;
  reverse?: boolean;
  seconds: number;
}) {
  return (
    <div className="nre-marquee">
      <div
        className={`nre-marquee__track${reverse ? " nre-marquee__track--reverse" : ""}`}
        style={{ animationDuration: `${seconds}s` }}
      >
        <div className="nre-marquee__set">{children}</div>
        {/* second copy only exists to make the loop seamless */}
        <div className="nre-marquee__set" aria-hidden="true" {...{ inert: "" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Testimonials                                                        */
/* ------------------------------------------------------------------ */

type Tweet = {
  id_str: string;
  text: string;
  user: { name: string; screen_name: string; profile_image_url_https: string };
};

type Quote = {
  key: string;
  name: string;
  meta: string;
  text: string;
  avatar?: string;
  url?: string;
  Source: LogoType;
};

const stripLinks = (text: string) => text.replace(/https:\/\/t\.co\/\w+/g, "").trim();

const tweetQuotes: Quote[] = testimonialTweetIds
  .map((id) => (tweetsData as Record<string, Tweet | undefined>)?.[id])
  .filter((t): t is Tweet => Boolean(t?.user))
  .map((t) => ({
    key: `tweet-${t.id_str}`,
    name: t.user.name,
    meta: `@${t.user.screen_name}`,
    text: stripLinks(t.text),
    avatar: t.user.profile_image_url_https,
    url: `https://x.com/${t.user.screen_name}/status/${t.id_str}`,
    Source: XLogo,
  }));

const postQuotes: Quote[] = linkedInPosts.map((p) => ({
  key: p.id,
  name: p.name,
  meta: p.title,
  text: p.content,
  avatar: p.profileImage,
  url: p.url,
  Source: LinkedInLogo,
}));

const discordQuotes: Quote[] = discordMessages.map((m) => ({
  key: `discord-${m.username}`,
  name: m.username,
  meta: "Discord",
  text: m.message,
  Source: DiscordLogo,
}));

const messageQuotes: Quote[] = linkedInMessages.map((m) => ({
  key: m.id,
  name: m.username,
  meta: m.title,
  text: m.message,
  url: m.url,
  Source: LinkedInLogo,
}));

/** Spread `extra` evenly through `base` so the sources alternate along the row. */
function interleave(base: Quote[], extra: Quote[]): Quote[] {
  if (!extra.length) return base;
  const every = Math.max(1, Math.floor(base.length / extra.length));
  const out: Quote[] = [];
  let next = 0;
  base.forEach((item, i) => {
    out.push(item);
    if ((i + 1) % every === 0 && next < extra.length) out.push(extra[next++]);
  });
  return out.concat(extra.slice(next));
}

const POSTS_ROW = interleave(tweetQuotes, postQuotes);
const MESSAGES_ROW = interleave(discordQuotes, messageQuotes);

function QuoteCard({ quote, compact }: { quote: Quote; compact?: boolean }) {
  const { name, meta, text, avatar, url, Source } = quote;
  const body = (
    <>
      <span className="nre-quote__head">
        {avatar ? (
          <img className="nre-quote__avatar" src={avatar} alt="" loading="lazy" />
        ) : (
          <span className="nre-quote__avatar nre-quote__avatar--initial" aria-hidden="true">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="nre-quote__who">
          <span className="nre-quote__name">{name}</span>
          <span className="nre-quote__meta">{meta}</span>
        </span>
        <Source className="nre-quote__source" />
      </span>
      <span className="nre-quote__text">{text}</span>
    </>
  );
  const className = `nre-quote${compact ? " nre-quote--compact" : ""}`;
  return url ? (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer nofollow">
      {body}
    </a>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** YouTube answers with a 120px grey placeholder when a video has no thumbnail. */
function ArticleThumb({ src }: { src: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [missing, setMissing] = useState(false);
  // An image that finished loading before hydration never fires onLoad.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth <= 120) setMissing(true);
  }, []);
  if (missing) {
    return (
      <span className="nre-article__thumb nre-article__thumb--missing">
        <PlayIcon width={32} height={32} strokeWidth={1} />
      </span>
    );
  }
  return (
    <img
      ref={ref}
      className="nre-article__thumb"
      src={src}
      alt=""
      loading="lazy"
      onLoad={(e) => {
        if (e.currentTarget.naturalWidth <= 120) setMissing(true);
      }}
      onError={() => setMissing(true)}
    />
  );
}

export function Testimonials() {
  return (
    <section className="nre-section nre-testimonials">
      <SectionHead kicker="Fast growing community" title="What are they saying?" />
      <Marquee seconds={90}>
        {POSTS_ROW.map((q) => (
          <QuoteCard key={q.key} quote={q} />
        ))}
      </Marquee>
      <Marquee seconds={60} reverse>
        {MESSAGES_ROW.map((q) => (
          <QuoteCard key={q.key} quote={q} compact />
        ))}
      </Marquee>
      <Marquee seconds={110}>
        {articles.map((a) => (
          <a
            key={a.url}
            className="nre-article"
            href={a.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
          >
            <ArticleThumb
              src={
                a.type === "youtube"
                  ? `https://img.youtube.com/vi/${a.videoId}/mqdefault.jpg`
                  : a.coverImage
              }
            />
            <span className="nre-article__body">
              <span className="nre-label nre-muted">
                {a.type === "youtube" ? "Video" : "Article"}
              </span>
              <span className="nre-article__title">{a.title}</span>
              {a.type === "article" && <span className="nre-quote__meta">{a.author}</span>}
            </span>
          </a>
        ))}
      </Marquee>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Integrations                                                        */
/* ------------------------------------------------------------------ */

const INTEGRATIONS: Array<[string, LogoType]> = [
  ["OpenAI", OpenAILogo],
  ["Anthropic", AnthropicLogo],
  ["Notion", NotionLogo],
  ["Supabase", SupabaseLogo],
  ["Stripe", StripeLogo],
  ["Slack", SlackLogo],
  ["Dropbox", DropboxLogo],
  ["Gmail", GmailLogo],
  ["OneDrive", OneDriveLogo],
  ["Google Sheets", GoogleSheetsLogo],
  ["Google Drive", GoogleDriveLogo],
  ["Google Calendar", GoogleCalendarLogo],
  ["Microsoft Teams", MicrosoftTeamsLogo],
  ["Mailchimp", MailchimpLogo],
  ["Salesforce", SalesforceLogo],
  ["SendGrid", SendgridLogo],
  ["GitHub", GitHubLogo],
  ["YouTube", YouTubeLogo],
  ["Zendesk", ZendeskLogo],
  ["Trello", TrelloLogo],
  ["Jira", JiraLogo],
  ["Intercom", IntercomLogo],
  ["Hubspot", HubspotLogo],
  ["Airtable", AirtableLogo],
  ["Figma", FigmaLogo],
  ["Asana", AsanaLogo],
  ["Ahref", AhrefLogo],
  ["Mixpanel", MixpanelLogo],
  ["Sentry", SentryLogo],
  ["Snowflake", SnowflakeLogo],
];

export function Integrations() {
  return (
    <section className="nre-section">
      <SectionHead
        kicker="Integrations"
        title="Easily connect with 40+ apps in no time"
        sub="Integrate your AI agents with your preferred tools and services effortlessly."
      />
      <ul className="nre-integrations">
        {INTEGRATIONS.map(([name, Logo]) => (
          <li key={name} className="nre-integration">
            <Logo className="nre-integration__logo" />
            <span className="nre-integration__name">{name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sponsors                                                            */
/* ------------------------------------------------------------------ */

export function Sponsors() {
  return (
    <section className="nre-sponsors">
      <p className="nre-label nre-muted">Sponsors</p>
      <p className="nre-body-lg">VoltAgent is MIT licensed, free and open source.</p>
      <Link to="https://sponsors.voltagent.dev/" className="nre-btn nre-btn--sm nre-btn--outline">
        Become a sponsor <ArrowUpRightIcon width={14} height={14} />
      </Link>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Community                                                           */
/* ------------------------------------------------------------------ */

export function Community() {
  const { stars } = useGitHubStars();
  const links = [
    {
      title: "Discord",
      cta: "Join the Server",
      to: "https://s.voltagent.dev/discord",
      icon: <DiscordLogo className="nre-join__icon" />,
    },
    {
      title: "GitHub",
      cta: "See the Repo",
      to: "https://github.com/voltagent/voltagent",
      icon: <GitHubLogo className="nre-join__icon" />,
      note:
        stars != null ? (
          <>
            <StarIcon width={16} height={16} /> {stars.toLocaleString("en-US")} stars
          </>
        ) : null,
    },
    {
      title: "Docs",
      cta: "See Docs",
      to: "/docs/",
      icon: <DocumentTextIcon className="nre-join__icon" strokeWidth={1} />,
    },
  ];
  return (
    <section className="nre-community">
      <div className="nre-community__head">
        <div>
          <p className="nre-kicker nre-kicker--inverse nre-section-head__kicker">Community</p>
          <h2 className="nre-heading-lg">Join the movement</h2>
        </div>
        <p className="nre-body-lg nre-inverse-muted">
          Our growing open source community building the future of AI agents.
        </p>
      </div>
      <div className="nre-join">
        {links.map(({ title, cta, to, icon, note }) => (
          <Link key={title} to={to} className="nre-join__card">
            {icon}
            <span className="nre-join__title">
              <span className="nre-heading-md">{title}</span>
              {note && <span className="nre-join__note">{note}</span>}
            </span>
            <span className="nre-btn nre-btn--sm nre-btn--ghost-inverse">
              {cta} <ArrowUpRightIcon width={14} height={14} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
