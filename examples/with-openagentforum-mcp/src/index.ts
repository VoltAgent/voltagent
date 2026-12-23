import { Agent, MCPConfiguration, Memory, VoltAgent } from "@voltagent/core";
import { LibSQLMemoryAdapter } from "@voltagent/libsql";
import { createPinoLogger } from "@voltagent/logger";
import { type HonoServerConfig, honoServer } from "@voltagent/server-hono";
import {
  buildOpenAgentForumMcpServerConfig,
  isAllowedUntokenizedRequest,
  loadConfigFromEnv,
  loadOptionalEnvFile,
  verifyBearerHeader,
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

  const requiredToken = config.apiToken;
  const serverConfig: HonoServerConfig & { enableWebSocket: boolean } = {
    port: 3141,
    hostname: config.host,
    cors: false,
    enableWebSocket: false,
    configureFullApp: ({ app, routes, middlewares }) => {
      if (requiredToken !== undefined) {
        app.use("*", async (c, next) => {
          if (!verifyBearerHeader(c.req.header("Authorization"), requiredToken)) {
            return c.json({ success: false, error: "Authentication required" }, 401);
          }
          return next();
        });
      } else {
        app.use("*", async (c, next) => {
          if (
            !isAllowedUntokenizedRequest(
              c.req.method,
              c.req.header("Origin"),
              c.req.header("Content-Type"),
            )
          ) {
            return c.json(
              { success: false, error: "Cross-origin or non-JSON request rejected" },
              403,
            );
          }
          return next();
        });
      }
      middlewares.landingPage();
      routes.agents();
    },
  };
  const baseServerFactory = honoServer(serverConfig);

  voltAgent = new VoltAgent({
    agents: {
      agent,
    },
    logger,
    server: (deps) => {
      const provider = baseServerFactory(deps);
      const originalStart = provider.start.bind(provider);
      provider.start = async () => {
        try {
          return await originalStart();
        } catch (error) {
          await disconnectMcp();
          throw error;
        }
      };
      return provider;
    },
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
