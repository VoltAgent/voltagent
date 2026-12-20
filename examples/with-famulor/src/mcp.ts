import { MCPConfiguration } from "@voltagent/core";

export const DEFAULT_FAMULOR_MCP_URL = "https://app.famulor.io/mcp";

export const FAMULOR_MCP_TOOLSETS = [
  "assistants",
  "calls",
  "campaigns",
  "messaging",
  "telephony",
  "knowledge",
  "dashboards",
  "automations",
  "billing",
  "settings",
  "platform",
  "migration",
  "tasks",
  "milian",
] as const;

export type FamulorMcpToolset = (typeof FAMULOR_MCP_TOOLSETS)[number];

export type FamulorMcpOptions = {
  apiKey?: string;
  mcpUrl?: string;
  toolsets?: string | readonly string[];
};

export function getFamulorMcpUrl(override?: string): string {
  return (override ?? process.env.FAMULOR_MCP_URL ?? DEFAULT_FAMULOR_MCP_URL).replace(/\/+$/, "");
}

export function normalizeToolsets(toolsets?: string | readonly string[]): string | undefined {
  const raw =
    typeof toolsets === "string"
      ? toolsets
      : Array.isArray(toolsets)
        ? toolsets.join(",")
        : (process.env.FAMULOR_MCP_TOOLSETS ?? "");

  const cleaned = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  return cleaned.length > 0 ? cleaned.join(",") : undefined;
}

export function buildFamulorMcpHeaders(options: FamulorMcpOptions = {}): Record<string, string> {
  const apiKey = options.apiKey ?? process.env.FAMULOR_API_KEY;
  if (!apiKey) {
    throw new Error("FAMULOR_API_KEY is required to connect to the Famulor MCP server.");
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
  };

  const toolsets = normalizeToolsets(options.toolsets);
  if (toolsets) {
    headers["X-MCP-Toolsets"] = toolsets;
  }

  return headers;
}

/**
 * Creates a VoltAgent MCPConfiguration connected to the Famulor Streamable HTTP MCP server.
 * By default this exposes all 14 Famulor MCP toolsets (642+ tools). Pass `toolsets` or set
 * `FAMULOR_MCP_TOOLSETS` to scope the catalog via the `X-MCP-Toolsets` header.
 */
export function createFamulorMcpConfig(options: FamulorMcpOptions = {}): MCPConfiguration {
  const url = getFamulorMcpUrl(options.mcpUrl);
  const headers = buildFamulorMcpHeaders(options);

  return new MCPConfiguration({
    servers: {
      famulor: {
        type: "http",
        url,
        requestInit: {
          headers,
        },
      },
    },
  });
}
