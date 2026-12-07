import Link from "@docusaurus/Link";
import {
  AcademicCapIcon,
  ArrowPathIcon,
  BoltIcon,
  BookOpenIcon,
  BriefcaseIcon,
  BuildingLibraryIcon,
  ChartBarIcon,
  ChatBubbleBottomCenterTextIcon,
  ChatBubbleLeftRightIcon,
  CircleStackIcon,
  CloudArrowUpIcon,
  CogIcon,
  CommandLineIcon,
  ComputerDesktopIcon,
  CurrencyDollarIcon,
  DocumentTextIcon,
  InformationCircleIcon,
  MegaphoneIcon,
  PencilSquareIcon,
  PuzzlePieceIcon,
  RocketLaunchIcon,
  ScaleIcon,
  ShieldCheckIcon,
  ShoppingCartIcon,
  UserGroupIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";
import { Bars3Icon, ChevronDownIcon, StarIcon, XMarkIcon } from "@heroicons/react/24/solid";
import type React from "react";
import { useState } from "react";
import { DiscordLogo } from "../../../static/img/logos/discord";
import { GitHubLogo } from "../../../static/img/logos/github";
import { useGitHubStars } from "../../contexts/GitHubStarsContext";
import useCasesData from "../usecases/usecases.json";
import { LogoMark } from "./Logo";

/*
 * Landing navbar: same items as the site navbar (src/components/navbar),
 * restyled with the DESIGN.md nav-bar / nav-link components.
 */

type Item = {
  title: string;
  desc?: string;
  to?: string;
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  soon?: boolean;
};
type Group = { heading?: string; items: Item[] };
type Menu = { label: string; groups: Group[]; wide?: boolean };

const USE_CASE_ICONS: Record<string, Item["Icon"]> = {
  "hr-agent": UserGroupIcon,
  "customer-support-agent": ChatBubbleLeftRightIcon,
  "sales-teams": BriefcaseIcon,
  "finance-agent": CurrencyDollarIcon,
  "development-agent": CogIcon,
  "marketing-agent": MegaphoneIcon,
  "legal-agent": ScaleIcon,
  "insurance-agent": ShieldCheckIcon,
  "industrial-agent": WrenchScrewdriverIcon,
  "education-agent": AcademicCapIcon,
  "government-agent": BuildingLibraryIcon,
  "documentation-agent": DocumentTextIcon,
};

const PRODUCTS: Menu = {
  label: "Products",
  groups: [
    {
      heading: "VoltOps",
      items: [
        {
          title: "Observability",
          desc: "Monitor LLM calls and agent behavior",
          to: "/voltops-llm-observability/",
          Icon: ComputerDesktopIcon,
        },
        {
          title: "Actions & Triggers",
          desc: "Triggers and actions for workflows",
          to: "/voltops/actions-triggers",
          Icon: ArrowPathIcon,
        },
        {
          title: "Evals",
          desc: "Evaluate and improve your agents",
          to: "/voltops/evals",
          Icon: ChartBarIcon,
        },
        {
          title: "Prompt Management",
          desc: "Manage and version your prompts",
          to: "/voltops/prompt-management",
          Icon: ChatBubbleBottomCenterTextIcon,
        },
        {
          title: "Deployment",
          desc: "Deploy AI agents to production",
          to: "/voltops/deployment/",
          Icon: CloudArrowUpIcon,
        },
        {
          title: "RAG",
          desc: "Retrieval Augmented Generation",
          to: "/voltops/rag",
          Icon: CircleStackIcon,
        },
      ],
    },
    {
      heading: "Open Source Framework",
      items: [
        {
          title: "VoltAgent",
          desc: "Build AI agents with TypeScript",
          to: "/docs/",
          Icon: BoltIcon,
        },
        {
          title: "Marketplace",
          desc: "Discover and share AI agents",
          to: "/ai-agent-marketplace/",
          Icon: ShoppingCartIcon,
          soon: true,
        },
        { title: "Agent Builder", desc: "Build no-code agents", Icon: PuzzlePieceIcon, soon: true },
      ],
    },
  ],
};

const USE_CASES: Menu = {
  label: "Use Cases",
  wide: true,
  groups: [
    {
      items: (useCasesData as Array<{ slug: string; title: string }>).map((u) => ({
        title: u.title,
        to: `/use-cases/${u.slug}`,
        Icon: USE_CASE_ICONS[u.slug] ?? BoltIcon,
      })),
    },
  ],
};

const RESOURCES: Menu = {
  label: "Resources",
  groups: [
    {
      heading: "Learn",
      items: [
        {
          title: "5 Steps Tutorial",
          desc: "Learn AI agent development in 5 steps",
          to: "/tutorial/introduction",
          Icon: BookOpenIcon,
        },
        {
          title: "Examples",
          desc: "Explore sample projects and code",
          to: "https://voltagent.dev/examples/",
          Icon: CommandLineIcon,
        },
      ],
    },
    {
      heading: "Connect",
      items: [
        { title: "Blog", desc: "Read the technical blog", to: "/blog/", Icon: PencilSquareIcon },
        {
          title: "About Us",
          desc: "Learn more about VoltAgent",
          to: "/about/",
          Icon: InformationCircleIcon,
        },
        {
          title: "Launch Week #2",
          desc: "Explore our product launch updates",
          to: "/launch-week-november-25/",
          Icon: RocketLaunchIcon,
        },
      ],
    },
  ],
};

const GITHUB_URL = "https://github.com/voltagent/voltagent/";
const DISCORD_URL = "https://s.voltagent.dev/discord/";
const CONSOLE_URL = "https://console.voltagent.dev/";

function formatStars(count: number | null) {
  if (count == null) return "";
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(
    count,
  );
}

function MenuItem({ item }: { item: Item }) {
  const body = (
    <>
      <item.Icon className="nre-menu__icon" strokeWidth={1.2} />
      <span className="nre-menu__text">
        <span className="nre-menu__title">{item.title}</span>
        {item.desc && <span className="nre-menu__desc">{item.desc}</span>}
      </span>
      {item.soon && <span className="nre-menu__tag">Soon</span>}
    </>
  );
  return item.to ? (
    <Link to={item.to} className="nre-menu__item">
      {body}
    </Link>
  ) : (
    <div className="nre-menu__item nre-menu__item--static">{body}</div>
  );
}

function Dropdown({ menu }: { menu: Menu }) {
  return (
    <div className="nre-dd">
      <button type="button" className="nre-nav__link nre-dd__trigger" aria-haspopup="true">
        {menu.label}
        <ChevronDownIcon width={14} height={14} />
      </button>
      <div className={`nre-menu${menu.wide ? " nre-menu--wide" : ""}`}>
        {menu.groups.map((g) => (
          <div key={g.heading ?? menu.label} className="nre-menu__group">
            {g.heading && <p className="nre-menu__heading">{g.heading}</p>}
            <div className="nre-menu__items">
              {g.items.map((item) => (
                <MenuItem key={item.title} item={item} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NreNav() {
  const [open, setOpen] = useState(false);
  const { stars } = useGitHubStars();

  return (
    <>
      <nav className="nre-nav" aria-label="Main">
        <Link to="/" className="nre-nav__logo" aria-label="VoltAgent home">
          <LogoMark />
          <span>voltagent</span>
        </Link>
        <div className="nre-nav__links">
          <Dropdown menu={PRODUCTS} />
          <Link to="/docs/" className="nre-nav__link">
            Documentation
          </Link>
          <Link to="/pricing/" className="nre-nav__link">
            Pricing
          </Link>
          <Dropdown menu={USE_CASES} />
          <Dropdown menu={RESOURCES} />
        </div>
        <div className="nre-nav__right">
          <Link
            to={GITHUB_URL}
            className="nre-nav__link nre-nav__link--cell"
            aria-label={`GitHub, ${stars ?? ""} stars`}
          >
            <GitHubLogo className="nre-nav__glyph" />
            <span>{formatStars(stars)}</span>
            <StarIcon width={14} height={14} />
          </Link>
          <Link
            to={DISCORD_URL}
            className="nre-nav__link nre-nav__link--cell nre-nav__icon-only"
            aria-label="Discord"
          >
            <DiscordLogo className="nre-nav__glyph" />
          </Link>
          <Link to={CONSOLE_URL} className="nre-btn nre-btn--dark nre-nav__cta">
            Try VoltOps
          </Link>
        </div>
        <button
          type="button"
          className="nre-nav__menu"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <XMarkIcon width={22} height={22} /> : <Bars3Icon width={22} height={22} />}
        </button>
      </nav>

      <div className="nre-nav__drawer" data-open={open}>
        {[PRODUCTS, USE_CASES, RESOURCES].map((menu) => (
          <details key={menu.label} className="nre-drawer__section">
            <summary className="nre-nav__link">
              {menu.label}
              <ChevronDownIcon width={14} height={14} />
            </summary>
            {menu.groups
              .flatMap((g) => g.items)
              .map((item) => (
                <MenuItem key={item.title} item={item} />
              ))}
          </details>
        ))}
        <Link to="/docs/" className="nre-nav__link">
          Documentation
        </Link>
        <Link to="/pricing/" className="nre-nav__link">
          Pricing
        </Link>
        <div className="nre-drawer__row">
          <Link to={GITHUB_URL} className="nre-nav__link">
            <GitHubLogo className="nre-nav__glyph" />
            {formatStars(stars)}
            <StarIcon width={14} height={14} />
          </Link>
          <Link to={DISCORD_URL} className="nre-nav__link">
            <DiscordLogo className="nre-nav__glyph" />
            Discord
          </Link>
        </div>
        <Link to={CONSOLE_URL} className="nre-btn nre-btn--dark">
          Try VoltOps
        </Link>
      </div>
    </>
  );
}
