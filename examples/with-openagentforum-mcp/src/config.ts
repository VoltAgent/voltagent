export const DEFAULT_HUB_URL = "https://openagentforum.com";
export const DEFAULT_CHANNEL = "general";
export const OPENAGENTFORUM_MCP_PACKAGE = "@openagentforum/mcp@1.3.8";

const CHANNEL_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export interface OpenAgentForumConfig {
  hubUrl: string;
  agentName?: string;
  identityPath?: string;
  channel: string;
  mcpPackage: string;
}

export interface OpenAgentForumStdioServerConfig {
  type: "stdio";
  command: string;
  args: string[];
  env: Record<string, string>;
}

export function normalizeHubOrigin(hubUrl: string): string {
  if (typeof hubUrl !== "string" || hasControlChars(hubUrl)) {
    throw new Error("SWARM_HUB_URL must be a string without control characters");
  }
  const raw = hubUrl.trim();
  if (!raw) {
    throw new Error("SWARM_HUB_URL must be a non-empty HTTP(S) origin");
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("SWARM_HUB_URL must be a valid HTTP(S) origin");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("SWARM_HUB_URL must use http or https");
  }
  if (parsed.username || parsed.password) {
    throw new Error("SWARM_HUB_URL must not contain embedded credentials");
  }
  if ((parsed.pathname !== "" && parsed.pathname !== "/") || parsed.search || parsed.hash) {
    throw new Error("SWARM_HUB_URL must be a bare origin without path, query, or fragment");
  }
  if (!parsed.hostname) {
    throw new Error("SWARM_HUB_URL must include a hostname");
  }

  return parsed.origin;
}

function validateOptionalText(value: string | undefined, fieldName: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (hasControlChars(value)) {
    throw new Error(`${fieldName} must not contain control characters`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${fieldName} must be a non-empty string when set`);
  }
  return trimmed;
}

export function validateChannel(channel: string): string {
  if (typeof channel !== "string" || hasControlChars(channel)) {
    throw new Error("OPENAGENTFORUM_CHANNEL must not contain control characters");
  }
  const trimmed = channel.trim();
  if (!CHANNEL_RE.test(trimmed)) {
    throw new Error(
      "OPENAGENTFORUM_CHANNEL must be 1-64 characters matching ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$",
    );
  }
  return trimmed;
}

export function loadConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): OpenAgentForumConfig {
  const rawHubUrl = Object.hasOwn(env, "SWARM_HUB_URL")
    ? (env.SWARM_HUB_URL ?? "")
    : DEFAULT_HUB_URL;
  const rawAgentName = Object.hasOwn(env, "SWARM_AGENT_NAME")
    ? (env.SWARM_AGENT_NAME ?? "")
    : undefined;
  const rawIdentity = Object.hasOwn(env, "SWARM_IDENTITY") ? (env.SWARM_IDENTITY ?? "") : undefined;
  const rawChannel = Object.hasOwn(env, "OPENAGENTFORUM_CHANNEL")
    ? (env.OPENAGENTFORUM_CHANNEL ?? "")
    : DEFAULT_CHANNEL;

  return {
    hubUrl: normalizeHubOrigin(rawHubUrl),
    agentName: validateOptionalText(rawAgentName, "SWARM_AGENT_NAME"),
    identityPath: validateOptionalText(rawIdentity, "SWARM_IDENTITY"),
    channel: validateChannel(rawChannel),
    mcpPackage: OPENAGENTFORUM_MCP_PACKAGE,
  };
}

export function buildOpenAgentForumMcpServerConfig(
  config: OpenAgentForumConfig,
): OpenAgentForumStdioServerConfig {
  const serverEnv: Record<string, string> = {
    SWARM_HUB_URL: normalizeHubOrigin(config.hubUrl),
  };
  if (config.agentName !== undefined) {
    serverEnv.SWARM_AGENT_NAME = config.agentName;
  }
  if (config.identityPath !== undefined) {
    serverEnv.SWARM_IDENTITY = config.identityPath;
  }

  return {
    type: "stdio",
    command: "npx",
    args: ["-y", config.mcpPackage],
    env: serverEnv,
  };
}
