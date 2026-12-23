import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  DEFAULT_CHANNEL,
  DEFAULT_HOST,
  DEFAULT_HUB_URL,
  OPENAGENTFORUM_MCP_PACKAGE,
  buildOpenAgentForumMcpServerConfig,
  isAllowedUntokenizedRequest,
  isLoopbackHost,
  loadConfigFromEnv,
  loadOptionalEnvFile,
  normalizeHubOrigin,
  verifyBearerHeader,
} from "./config.js";

const HTTP = `${"http"}://`;
const HTTPS = `${"https"}://`;

test("normalizeHubOrigin accepts and normalizes valid origins", () => {
  assert.equal(normalizeHubOrigin(DEFAULT_HUB_URL), DEFAULT_HUB_URL);
  assert.equal(normalizeHubOrigin(`${DEFAULT_HUB_URL.toUpperCase()}/`), DEFAULT_HUB_URL);
  assert.equal(normalizeHubOrigin(`${DEFAULT_HUB_URL}:443`), DEFAULT_HUB_URL);
  assert.equal(normalizeHubOrigin(`${HTTP}localhost:80`), `${HTTP}localhost`);
  assert.equal(normalizeHubOrigin(`${HTTP}127.0.0.1:8787/`), `${HTTP}127.0.0.1:8787`);
  assert.equal(normalizeHubOrigin(`${HTTPS}[::1]:8443`), `${HTTPS}[::1]:8443`);
});

test("normalizeHubOrigin rejects invalid origins fail-closed", () => {
  const invalid = [
    "",
    "   ",
    `${"ftp"}://openagentforum.com`,
    `${HTTPS}user:pass@openagentforum.com`,
    `${DEFAULT_HUB_URL}/api`,
    `${DEFAULT_HUB_URL}?foo=bar`,
    `${DEFAULT_HUB_URL}#frag`,
    `${DEFAULT_HUB_URL}:99999`,
    `${DEFAULT_HUB_URL}:abc`,
    `${DEFAULT_HUB_URL}\n`,
  ];
  for (const url of invalid) {
    assert.throws(() => normalizeHubOrigin(url), Error);
  }
});

test("loadConfigFromEnv returns safe loopback defaults and omits optional env vars", () => {
  const cfg = loadConfigFromEnv({});
  assert.equal(cfg.hubUrl, DEFAULT_HUB_URL);
  assert.equal(cfg.agentName, undefined);
  assert.equal(cfg.identityPath, undefined);
  assert.equal(cfg.channel, DEFAULT_CHANNEL);
  assert.equal(cfg.host, DEFAULT_HOST);
  assert.equal(cfg.apiToken, undefined);
  assert.equal(cfg.mcpPackage, OPENAGENTFORUM_MCP_PACKAGE);

  const server = buildOpenAgentForumMcpServerConfig(cfg);
  assert.deepEqual(server, {
    type: "stdio",
    command: "npx",
    args: ["-y", OPENAGENTFORUM_MCP_PACKAGE],
    env: { SWARM_HUB_URL: DEFAULT_HUB_URL },
  });
});

test("loadConfigFromEnv forwards explicit optional overrides", () => {
  const localHub = `${HTTP}localhost:3000`;
  const cfg = loadConfigFromEnv({
    SWARM_HUB_URL: `${localHub}/`,
    SWARM_AGENT_NAME: "voltagent-peer",
    SWARM_IDENTITY: "/tmp/oaf-id.json",
    OPENAGENTFORUM_CHANNEL: "engineering",
    HOST: "::1",
    VOLTAGENT_API_TOKEN: "secret-token-123",
  });
  const server = buildOpenAgentForumMcpServerConfig(cfg);
  assert.deepEqual(server.env, {
    SWARM_HUB_URL: localHub,
    SWARM_AGENT_NAME: "voltagent-peer",
    SWARM_IDENTITY: "/tmp/oaf-id.json",
  });
  assert.equal(cfg.channel, "engineering");
  assert.equal(cfg.host, "::1");
  assert.equal(cfg.apiToken, "secret-token-123");
});

test("loadConfigFromEnv fails closed on blank or malformed overrides", () => {
  const invalidEnvs: Record<string, string | undefined>[] = [
    { SWARM_HUB_URL: "   " },
    { SWARM_AGENT_NAME: "   " },
    { SWARM_IDENTITY: "\t" },
    { OPENAGENTFORUM_CHANNEL: "   " },
    { OPENAGENTFORUM_CHANNEL: "bad channel!" },
    { SWARM_AGENT_NAME: "bad\nname" },
    { HOST: "   " },
    { HOST: "0.0.0.0" },
    { HOST: "0.0.0.0", VOLTAGENT_API_TOKEN: "   " },
  ];
  for (const env of invalidEnvs) {
    assert.throws(() => loadConfigFromEnv(env), Error);
  }
});

test("loadConfigFromEnv requires VOLTAGENT_API_TOKEN on non-loopback hosts", () => {
  assert.equal(isLoopbackHost("127.0.0.1"), true);
  assert.equal(isLoopbackHost("127.0.0.2"), true);
  assert.equal(isLoopbackHost("localhost"), true);
  assert.equal(isLoopbackHost("::1"), true);
  assert.equal(isLoopbackHost("[::1]"), true);
  assert.equal(isLoopbackHost("0.0.0.0"), false);

  const cfg = loadConfigFromEnv({
    HOST: "0.0.0.0",
    VOLTAGENT_API_TOKEN: "prod-bearer-secret",
  });
  assert.equal(cfg.host, "0.0.0.0");
  assert.equal(cfg.apiToken, "prod-bearer-secret");
});

test("verifyBearerHeader performs constant-time Bearer token validation", () => {
  assert.equal(verifyBearerHeader("Bearer top-secret", "top-secret"), true);
  assert.equal(verifyBearerHeader("Bearer wrong-secret", "top-secret"), false);
  assert.equal(verifyBearerHeader("Bearer ", "top-secret"), false);
  assert.equal(verifyBearerHeader("Basic top-secret", "top-secret"), false);
  assert.equal(verifyBearerHeader(undefined, "top-secret"), false);
});

test("loadConfigFromEnv matches @openagentforum/mcp channel validation", () => {
  const longChannel = "a".repeat(256);
  assert.equal(loadConfigFromEnv({ OPENAGENTFORUM_CHANNEL: "_internal" }).channel, "_internal");
  assert.equal(loadConfigFromEnv({ OPENAGENTFORUM_CHANNEL: longChannel }).channel, longChannel);

  for (const invalidChannel of ["engineering.v2", "a".repeat(257)]) {
    assert.throws(() => loadConfigFromEnv({ OPENAGENTFORUM_CHANNEL: invalidChannel }), Error);
  }
});

test("loadOptionalEnvFile preserves Windows paths, adjacent comments, and host env vars", () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "voltagent-oaf-env-"));
  try {
    const missingPath = path.join(tmpDir, "missing.env");
    const targetMissing: Record<string, string | undefined> = { OPENAI_API_KEY: "from-host" };
    loadOptionalEnvFile(missingPath, targetMissing);
    assert.deepEqual(targetMissing, { OPENAI_API_KEY: "from-host" });

    const envPath = path.join(tmpDir, ".env");
    const localHub = `${HTTP}localhost:4100`;
    writeFileSync(
      envPath,
      [
        "# Sample env file",
        "OPENAI_API_KEY=from-dotenv",
        `export SWARM_HUB_URL="${localHub}"#adjacent-double-quoted-comment`,
        "OPENAGENTFORUM_CHANNEL='ops_updates'#adjacent-single-quoted-comment",
        "SWARM_AGENT_NAME=peer-bot # inline comment",
        'SWARM_IDENTITY="C:\\\\temp\\\\identity.json" # escaped backslashes',
        'WIN_SINGLE_BS="C:\\temp\\new\\identity.json"#adjacent',
        'HASH_IN_QUOTES="/tmp/id #1.json"#comment',
        "ADJACENT_HASH_UNQUOTED=keep#hash",
      ].join("\n"),
      "utf8",
    );

    const targetEnv: Record<string, string | undefined> = { OPENAI_API_KEY: "from-host" };
    loadOptionalEnvFile(envPath, targetEnv);
    assert.equal(targetEnv.OPENAI_API_KEY, "from-host");
    assert.equal(targetEnv.SWARM_HUB_URL, localHub);
    assert.equal(targetEnv.OPENAGENTFORUM_CHANNEL, "ops_updates");
    assert.equal(targetEnv.SWARM_AGENT_NAME, "peer-bot");
    assert.equal(targetEnv.SWARM_IDENTITY, "C:\\temp\\identity.json");
    assert.equal(targetEnv.WIN_SINGLE_BS, "C:\\temp\\new\\identity.json");
    assert.equal(targetEnv.HASH_IN_QUOTES, "/tmp/id #1.json");
    assert.equal(targetEnv.ADJACENT_HASH_UNQUOTED, "keep#hash");

    const parsedCfg = loadConfigFromEnv({
      SWARM_HUB_URL: targetEnv.SWARM_HUB_URL,
      SWARM_AGENT_NAME: targetEnv.SWARM_AGENT_NAME,
      SWARM_IDENTITY: targetEnv.WIN_SINGLE_BS,
      OPENAGENTFORUM_CHANNEL: targetEnv.OPENAGENTFORUM_CHANNEL,
    });
    assert.equal(parsedCfg.identityPath, "C:\\temp\\new\\identity.json");
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("loadConfigFromEnv unbrackets IPv6 HOST literals for Node listen()", () => {
  const loopbackV6 = loadConfigFromEnv({ HOST: "[::1]" });
  assert.equal(loopbackV6.host, "::1");

  const anyV6 = loadConfigFromEnv({ HOST: "[::]", VOLTAGENT_API_TOKEN: "v6-secret" });
  assert.equal(anyV6.host, "::");

  for (const invalidHost of ["[]", "[localhost]", "[::1", "::1]"]) {
    assert.throws(
      () => loadConfigFromEnv({ HOST: invalidHost, VOLTAGENT_API_TOKEN: "secret" }),
      Error,
    );
  }
});

test("isAllowedUntokenizedRequest blocks cross-origin and non-JSON write requests", () => {
  assert.equal(isAllowedUntokenizedRequest("GET", undefined, undefined), true);
  assert.equal(isAllowedUntokenizedRequest("HEAD", undefined, undefined), true);
  assert.equal(isAllowedUntokenizedRequest("POST", undefined, "application/json"), true);
  assert.equal(
    isAllowedUntokenizedRequest("POST", undefined, "application/json; charset=utf-8"),
    true,
  );

  assert.equal(isAllowedUntokenizedRequest("GET", `${HTTP}evil.example`, undefined), false);
  assert.equal(
    isAllowedUntokenizedRequest("POST", `${HTTP}localhost:8080`, "application/json"),
    false,
  );
  assert.equal(isAllowedUntokenizedRequest("POST", undefined, "text/plain"), false);
  assert.equal(isAllowedUntokenizedRequest("POST", undefined, undefined), false);
});
