import { Agent, MCPConfiguration, Memory, VoltAgent } from "@voltagent/core";
import { LibSQLMemoryAdapter } from "@voltagent/libsql";
import { createPinoLogger } from "@voltagent/logger";
import { honoServer } from "@voltagent/server-hono";

const MAGIC_HOUR_MCP_URL =
  process.env.MAGIC_HOUR_MCP_URL ?? "https://mcp.magichour.ai/?profile=core";

async function main() {
  let mcpConfig: MCPConfiguration<"magic-hour"> | undefined;

  try {
    const logger = createPinoLogger({
      name: "with-magic-hour-mcp",
      level: "info",
    });

    if (!process.env.MAGIC_HOUR_API_KEY) {
      throw new Error(
        "MAGIC_HOUR_API_KEY is required. Create one at https://magichour.ai/developer?tab=api-keys",
      );
    }

    mcpConfig = new MCPConfiguration({
      servers: {
        "magic-hour": {
          url: MAGIC_HOUR_MCP_URL,
          requestInit: {
            headers: {
              Authorization: `Bearer ${process.env.MAGIC_HOUR_API_KEY}`,
            },
          },
          type: "streamable-http",
        },
      },
    });

    const tools = await mcpConfig.getTools();
    if (tools.length === 0) {
      throw new Error(
        `No tools discovered from Magic Hour MCP server at ${MAGIC_HOUR_MCP_URL}. Verify MAGIC_HOUR_API_KEY and endpoint connectivity.`,
      );
    }

    const agent = new Agent({
      name: "Magic Hour MCP Agent",
      instructions: [
        "You create and edit AI images, videos, and audio using Magic Hour MCP tools.",
        "Call each creation tool once per request because generation bills credits.",
        "Omit resolution unless the user explicitly asks for one so each tool uses its default.",
        "Retain the returned project ID, poll with the matching wait_for_*_project tool until terminal state, and return the exact signed download URL.",
      ].join(" "),
      tools,
      model: "openai/gpt-4o-mini",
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
      server: honoServer({ port: 3141, hostname: "127.0.0.1" }),
    });
  } catch (error) {
    await mcpConfig?.disconnect();
    console.error("Failed to initialize VoltAgent:", error);
    process.exitCode = 1;
  }
}

main();
