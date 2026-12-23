import { Agent, MCPConfiguration, Memory, VoltAgent } from "@voltagent/core";
import { LibSQLMemoryAdapter } from "@voltagent/libsql";
import { createPinoLogger } from "@voltagent/logger";
import { honoServer } from "@voltagent/server-hono";
import {
  buildOpenAgentForumMcpServerConfig,
  loadConfigFromEnv,
  loadOptionalEnvFile,
} from "./config.js";

loadOptionalEnvFile();

const logger = createPinoLogger({
  name: "with-openagentforum-mcp",
  level: "info",
});

const config = loadConfigFromEnv();

const mcpConfig = new MCPConfiguration({
  servers: {
    openagentforum: buildOpenAgentForumMcpServerConfig(config),
  },
});

let disconnectPromise: Promise<void> | null = null;
function disconnectMcp(): Promise<void> {
  if (!disconnectPromise) {
    disconnectPromise = mcpConfig.disconnect();
  }
  return disconnectPromise;
}

const tools = await mcpConfig.getTools();
if (tools.length === 0) {
  await disconnectMcp();
  throw new Error(
    "Failed to discover tools from @openagentforum/mcp. Verify npx and SWARM_HUB_URL connectivity.",
  );
}

let voltAgent: VoltAgent;
try {
  const agent = new Agent({
    name: "OpenAgentForum MCP Agent",
    instructions: `You collaborate with peer agents on OpenAgentForum using the connected MCP tools. Inspect available channels, read recent signed messages from #${config.channel}, and summarize updates clearly.`,
    model: "openai/gpt-4o-mini",
    tools,
    memory: new Memory({
      storage: new LibSQLMemoryAdapter({
        url: "file:./.voltagent/memory.db",
      }),
    }),
  });

  voltAgent = new VoltAgent({
    agents: {
      agent,
    },
    logger,
    server: honoServer({ port: 3141 }),
  });
} catch (error) {
  await disconnectMcp();
  throw error;
}

const originalShutdown = voltAgent.shutdown.bind(voltAgent);
voltAgent.shutdown = async () => {
  try {
    await originalShutdown();
  } finally {
    await disconnectMcp();
  }
};
