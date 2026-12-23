import { createHash, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

export const DEFAULT_HUB_URL = "https://openagentforum.com";
export const DEFAULT_CHANNEL = "general";
export const DEFAULT_HOST = "127.0.0.1";
export const OPENAGENTFORUM_MCP_PACKAGE = "@openagentforum/mcp@1.3.8";

const CHANNEL_RE = /^[a-zA-Z0-9_-]{1,256}$/;
const ENV_ASSIGNMENT_RE = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/;
const IPV4_LOOPBACK_RE = /^127(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

function unescapeDoubleQuoted(raw: string): string | null {
  let out = "";
  for (let i = 1; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === '"') {
      const rest = raw.slice(i + 1).trimStart();
      if (rest === "" || rest.startsWith("#")) {
        return out;
      }
      return null;
    }
    if (ch === "\\" && i + 1 < raw.length) {
      const next = raw[i + 1];
      if (next === '"' || next === "\\") {
        out += next;
        i += 1;
      } else {
        out += ch;
      }
    } else {
      out += ch;
    }
  }
  return null;
}

function parseEnvValue(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (trimmed.startsWith('"')) {
    const parsed = unescapeDoubleQuoted(trimmed);
    if (parsed !== null) {
      return parsed;
    }
  }
  if (trimmed.startsWith("'")) {
    const closeIdx = trimmed.indexOf("'", 1);
    if (closeIdx !== -1) {
      const rest = trimmed.slice(closeIdx + 1).trimStart();
      if (rest === "" || rest.startsWith("#")) {
        return trimmed.slice(1, closeIdx);
      }
    }
  }
  const commentMatch = /\s+#/.exec(trimmed);
  return commentMatch ? trimmed.slice(0, commentMatch.index).trimEnd() : trimmed;
}

export function loadOptionalEnvFile(
  filePath: string = path.resolve(process.cwd(), ".env"),
  targetEnv: Record<string, string | undefined> = process.env,
): void {
  let content: string;
  try {
    content = readFileSync(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return;
    }
    throw error;
  }

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const match = ENV_ASSIGNMENT_RE.exec(trimmed);
    if (!match) {
      continue;
    }
    const [, key, rawVal] = match;
    if (!Object.hasOwn(targetEnv, key)) {
      targetEnv[key] = parseEnvValue(rawVal);
    }
  }
}

export interface OpenAgentForumConfig {
  hubUrl: string;
  agentName?: string;
  identityPath?: string;
  channel: string;
  host: string;
  apiToken?: string;
  mcpPackage: string;
}

export interface OpenAgentForumStdioServerConfig {
  type: "stdio";
  command: string;
  args: string[];
  env: Record<string, string>;
}

export function isLoopbackHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  const unbracketed =
    normalized.startsWith("[") && normalized.endsWith("]") ? normalized.slice(1, -1) : normalized;
  return unbracketed === "localhost" || unbracketed === "::1" || IPV4_LOOPBACK_RE.test(unbracketed);
}

function validateHost(rawHost: string): string {
  if (typeof rawHost !== "string" || hasControlChars(rawHost)) {
    throw new Error("HOST must be a string without control characters");
  }
  const trimmed = rawHost.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    throw new Error("HOST must be a non-empty hostname or IP address without whitespace");
  }
  if (trimmed.startsWith("[") || trimmed.endsWith("]")) {
    if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
      throw new Error("HOST has mismatched IPv6 brackets");
    }
    const inner = trimmed.slice(1, -1);
    if (!inner || !inner.includes(":")) {
      throw new Error("Bracketed HOST must contain a valid IPv6 literal");
    }
    return inner;
  }
  return trimmed;
}

export function isAllowedUntokenizedRequest(
  method: string,
  originHeader: string | undefined,
  contentTypeHeader: string | undefined,
): boolean {
  if (originHeader !== undefined) {
    return false;
  }
  const upperMethod = method.toUpperCase();
  const hasBody = upperMethod !== "GET" && upperMethod !== "HEAD";
  if (hasBody) {
    const normalizedCt = (contentTypeHeader ?? "").trim().toLowerCase();
    if (normalizedCt !== "application/json" && !normalizedCt.startsWith("application/json;")) {
      return false;
    }
  }
  return true;
}

export function verifyBearerHeader(authHeader: string | undefined, expectedToken: string): boolean {
  if (!expectedToken || typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    return false;
  }
  const provided = authHeader.slice("Bearer ".length);
  if (!provided) {
    return false;
  }
  const providedDigest = createHash("sha256").update(provided, "utf8").digest();
  const expectedDigest = createHash("sha256").update(expectedToken, "utf8").digest();
  return timingSafeEqual(providedDigest, expectedDigest);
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
      "OPENAGENTFORUM_CHANNEL must be 1-256 characters matching ^[a-zA-Z0-9_-]{1,256}$",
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
  const rawHost = Object.hasOwn(env, "HOST") ? (env.HOST ?? "") : DEFAULT_HOST;
  const rawApiToken = Object.hasOwn(env, "VOLTAGENT_API_TOKEN")
    ? (env.VOLTAGENT_API_TOKEN ?? "")
    : undefined;

  const host = validateHost(rawHost);
  const apiToken = validateOptionalText(rawApiToken, "VOLTAGENT_API_TOKEN");
  if (!isLoopbackHost(host) && apiToken === undefined) {
    throw new Error("VOLTAGENT_API_TOKEN is required when HOST is not a loopback address");
  }

  return {
    hubUrl: normalizeHubOrigin(rawHubUrl),
    agentName: validateOptionalText(rawAgentName, "SWARM_AGENT_NAME"),
    identityPath: validateOptionalText(rawIdentity, "SWARM_IDENTITY"),
    channel: validateChannel(rawChannel),
    host,
    apiToken,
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
