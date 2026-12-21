import Link from "@docusaurus/Link";
import { ArrowUpRightIcon, DocumentTextIcon, PlayIcon, TagIcon } from "@heroicons/react/24/outline";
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

import type React from "react";
import { useState } from "react";
import { useGitHubStars } from "../../contexts/GitHubStarsContext";
import { articles, linkedInMessages, linkedInPosts } from "../testimonials/data";
import { SectionHead } from "./SectionHead";

type LogoType = React.ComponentType<{ className?: string }>;

// Use excerpts from the public posts, with a link to each original.
const featured = [
  ...linkedInPosts
    .filter((post) => post.id === "linkedin-2" || post.id === "linkedin-4")
    .map((post) => ({
      name: post.name,
      title: post.title.split(" | ")[0],
      url: post.url,
      photo: post.profileImage,
      text: post.content.split(post.id === "linkedin-2" ? " using:" : " Backed by")[0],
    })),
  ...linkedInMessages
    .filter((post) => post.id === "linkedin-msg-1")
    .map((post) => ({
      name: post.username,
      title: post.title,
      url: post.url,
      photo: post.avatar,
      text: post.message.split(" 🙌")[0],
    })),
];

export function Testimonials() {
  return (
    <section className="nre-section">
      <SectionHead kicker="Community voices" title="From the community" />
      <div className="nre-quotes">
        {featured.map((post) => (
          <a
            className="nre-quote"
            key={post.url}
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <p className="nre-body-lg">“{post.text}”</p>
            <span className="nre-quote__byline">
              {post.photo ? (
                <img width="40" height="40" loading="lazy" src={post.photo} alt="" />
              ) : (
                <span className="nre-initials">
                  {post.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
              )}
              <span>
                {post.name}
                <small>{post.title}</small>
              </span>
              <LinkedInLogo className="nre-quote__icon" />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

export function Resources() {
  const [expanded, setExpanded] = useState(false);
  const videos = articles.filter((item) => item.type === "youtube");
  return (
    <section className="nre-section">
      <SectionHead kicker="Resources" title="Community guides and videos">
        <Link className="nre-doc-link" to="/blog/">
          Read the blog <ArrowUpRightIcon width={15} />
        </Link>
      </SectionHead>
      <div className="nre-guides">
        {articles
          .filter((item) => item.type === "article")
          .map((item) => (
            <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer">
              <DocumentTextIcon width={20} />
              <span>{item.title}</span>
              <ArrowUpRightIcon width={16} />
            </a>
          ))}
        {videos.slice(0, expanded ? videos.length : 3).map((item) => (
          <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer">
            <PlayIcon width={20} />
            <span>{item.title}</span>
            <ArrowUpRightIcon width={16} />
          </a>
        ))}
      </div>
      <button
        type="button"
        className="nre-guides__more"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? "Show fewer videos" : "View all videos"} {expanded ? "−" : "+"}
      </button>
    </section>
  );
}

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
  ["Ahrefs", AhrefLogo],
  ["Mixpanel", MixpanelLogo],
  ["Sentry", SentryLogo],
  ["Snowflake", SnowflakeLogo],
];

export function Integrations() {
  return (
    <section className="nre-section">
      <SectionHead
        kicker="Integrations"
        title="Connect your existing tools"
        sub="Give agents access to the apps and data your team uses."
        doc="/actions-triggers-docs/"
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
  const repo = "https://github.com/voltagent/voltagent";
  const links = [
    {
      title: stars ? `${stars.toLocaleString("en-US")} stars` : "GitHub",
      label: "Explore repository",
      Icon: GitHubLogo,
      to: repo,
    },
    { title: "Releases", label: "See release history", Icon: TagIcon, to: `${repo}/releases` },
    {
      title: "Discord",
      label: "Join the server",
      Icon: DiscordLogo,
      to: "https://s.voltagent.dev/discord",
    },
  ];
  return (
    <section className="nre-community">
      <p className="nre-kicker nre-kicker--inverse">Open source community</p>
      <h2 className="nre-heading-lg">Built in the open</h2>
      <div className="nre-join">
        {links.map(({ title, label, Icon, to }) => (
          <a key={to} className="nre-join__card" href={to}>
            <Icon className="nre-join__icon" />
            <span className="nre-heading-md">{title}</span>
            <span>
              {label} <ArrowUpRightIcon width={14} />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
