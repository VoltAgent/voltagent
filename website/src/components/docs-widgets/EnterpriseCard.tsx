import { BuildingOffice2Icon, ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";

const POINTS = [
  "Deploy with Docker or Kubernetes on any cloud provider",
  "Slack Priority Support",
  "Unlimited tracing & role-based access control",
  "Works with AWS, GCP, Azure, or on-premise environments",
  "Connect to your existing auth and security infrastructure",
  "Custom MSA",
];

/** Enterprise and self-hosting offer: a black head bar over a canvas cell. */
export default function EnterpriseCard() {
  return (
    <div className="nd-enterprise">
      <div className="nd-enterprise__head">
        <BuildingOffice2Icon className="nd-enterprise__icon" strokeWidth={1.2} aria-hidden="true" />
        <span>Enterprise Support + Self-hosted</span>
      </div>
      <div className="nd-enterprise__body">
        <p className="nd-enterprise__lead">
          For teams that need to self-host VoltAgent Console. We also offer enterprise support:
        </p>
        <ul className="nd-enterprise__list">
          {POINTS.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <a
          href="https://forms.gle/nmXKC7RbYhouBs2A6"
          target="_blank"
          rel="noopener noreferrer"
          className="nd-btn nd-btn--dark"
        >
          <ChatBubbleLeftRightIcon className="nd-btn__icon" strokeWidth={1.5} aria-hidden="true" />
          Contact us for enterprise
        </a>
      </div>
    </div>
  );
}
