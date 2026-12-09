import { Agent, MCPConfiguration, Memory, VoltAgent } from "@voltagent/core";
import { LibSQLMemoryAdapter } from "@voltagent/libsql";
import { createPinoLogger } from "@voltagent/logger";
import { honoServer } from "@voltagent/server-hono";

async function main() {
  try {
    const logger = createPinoLogger({
      name: "with-floo-mcp",
      level: "info",
    });

    const flooMcpConfig = new MCPConfiguration({
      servers: {
        floo: {
          type: "http",
          url: "https://api.getfloo.com/mcp",
          requestInit: {
            headers: { Authorization: `Bearer ${process.env.FLOO_KEY}` },
          },
        },
      },
    });

    const flooTools = await flooMcpConfig.getTools();

    const agent = new Agent({
      id: "floo-mcp",
      name: "Floo MCP Agent",
      instructions:
        "You are a helpful assistant that can deploy and manage production web apps on Floo. Use the Floo tools to list organizations and apps, create and deploy apps, set environment variables, and check deploy logs.",
      tools: flooTools,
      model: "openai/gpt-4o-mini",
      markdown: true,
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
  } catch (error) {
    console.error("Failed to initialize VoltAgent:", error);
  }
}

main();
