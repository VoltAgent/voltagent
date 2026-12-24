import { Agent, Memory, VoltAgent } from "@voltagent/core";
import { LibSQLMemoryAdapter } from "@voltagent/libsql";
import { createPinoLogger } from "@voltagent/logger";
import { honoServer } from "@voltagent/server-hono";
import { createFamulorMcpConfig } from "./mcp.js";
import { famulorApiTools } from "./tools.js";

(async () => {
  const logger = createPinoLogger({
    name: "with-famulor",
    level: "info",
  });

  const sharedMemory = new Memory({
    storage: new LibSQLMemoryAdapter({
      url: "file:./.voltagent/memory.db",
    }),
  });

  const famulorApiAgent = new Agent({
    name: "famulor-api-agent",
    instructions: `You manage a Famulor AgentOS workspace using typed Platform API v1 tools.

You can inspect assistants, phone numbers, call history and transcripts, campaigns, leads, scheduled callbacks, knowledge bases, tools, webhooks, automations, dashboards, and account balance.
Always ask for explicit user confirmation before triggering outbound calls or mutating campaign leads.
If a tool reports a missing FAMULOR_API_KEY or HTTP error, explain the setup or retry path clearly.`,
    model: "openai/gpt-4o-mini",
    tools: famulorApiTools,
    memory: sharedMemory,
  });

  const agents: Record<string, Agent> = {
    famulorApiAgent,
  };

  if (process.env.FAMULOR_API_KEY) {
    let mcpConfig: ReturnType<typeof createFamulorMcpConfig> | undefined;
    try {
      mcpConfig = createFamulorMcpConfig();
      const mcpTools = await mcpConfig.getTools();

      // MCPConfiguration.getTools() swallows connection/discovery errors and
      // returns an empty list, so treat "no tools" as a failed connection.
      if (mcpTools.length === 0) {
        throw new Error(
          "Famulor MCP server returned no tools (connection or authentication failed).",
        );
      }

      agents.famulorMcpAgent = new Agent({
        name: "famulor-mcp-agent",
        instructions: `You are connected to the Famulor AgentOS MCP server (https://app.famulor.io/mcp) with access to the full workspace tool catalog (assistants, calls, campaigns, messaging, telephony, knowledge bases, dashboards, automations, billing, settings, and more).

Use read-only tools freely to inspect the workspace. Always ask for explicit user confirmation before placing outbound calls, sending WhatsApp/SMS messages, or modifying live workspace resources.`,
        model: "openai/gpt-4o-mini",
        tools: mcpTools,
        memory: sharedMemory,
      });

      logger.info(`Connected to Famulor MCP server (${mcpTools.length} tools loaded)`);
    } catch (error) {
      // Close any MCP client that connected before discovery failed or returned no tools.
      await mcpConfig?.disconnect().catch(() => undefined);
      logger.warn("Could not connect to Famulor MCP server; starting with famulorApiAgent only.", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  } else {
    logger.warn("FAMULOR_API_KEY is not set; skipping Famulor MCP connection on startup.");
  }

  new VoltAgent({
    agents,
    logger,
    server: honoServer({ port: 3141 }),
  });
})();
