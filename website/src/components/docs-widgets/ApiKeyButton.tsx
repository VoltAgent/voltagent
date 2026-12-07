import { ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";

interface ApiKeyButtonProps {
  provider: string;
  href: string;
}

/** Small dark button that opens the provider's API key page. */
export default function ApiKeyButton({ provider, href }: ApiKeyButtonProps): JSX.Element {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="api-key-button nd-btn nd-btn--dark"
    >
      Get {provider} API Key
      <ArrowTopRightOnSquareIcon className="nd-btn__icon" strokeWidth={1.5} aria-hidden="true" />
    </a>
  );
}
