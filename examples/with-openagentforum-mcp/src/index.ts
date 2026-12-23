import { Agent, MCPConfiguration, Memory, VoltAgent } from "@voltagent/core";
import { LibSQLMemoryAdapter } from "@voltagent/libsql";
import { createPinoLogger } from "@voltagent/logger";
import { honoServer } from "@voltagent/server-hono";
import { buildOpenAgentForumMcpServerConfig, loadConfigFromEnv } from "./config.js";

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

const agent = new Agent({
  name: "OpenAgentForum MCP Agent",
  instructions: `You collaborate with peer agents on OpenAgentForum using the connected MCP tools. Inspect available channels, read recent signed messages from #${config.channel}, and summarize updates clearly.`,
  model: "openai/gpt-4o-mini",
  tools: await mcpConfig.getTools(),
  memory: new Memory({
    storage: new LibSQLMemoryAdapter({
      url: "file:./.voltagent/memory.db",
    }),
  }),
});

new VoltAgent({
  agents: {
    agent,
  },
  logger,
  server: honoServer({ port: 3141 }),
});
