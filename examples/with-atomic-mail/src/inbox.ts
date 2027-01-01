import { MCPConfiguration, type Tool } from "@voltagent/core";

const inboxTools = ["read_inbox", "search_messages", "read_message"];

export async function withInboxTools(
  apiKey: string | undefined,
  run: (tools: Tool[]) => Promise<void>,
) {
  if (!apiKey?.trim()) {
    throw new Error("Set ATOMIC_MAIL_API_KEY in .env to a linked inbox's API key.");
  }

  const mcp = new MCPConfiguration({
    servers: {
      atomicmail: {
        type: "streamable-http",
        url: "https://mcp.atomicmail.ai/mcp",
        requestInit: {
          headers: { Authorization: `Bearer ${apiKey.trim()}` },
          redirect: "error",
        },
      },
    },
    authorization: {
      filterOnDiscovery: true,
      checkOnExecution: true,
      can: ({ serverName, toolName }) =>
        serverName === "atomicmail" && inboxTools.includes(toolName),
    },
  });

  try {
    const tools = await mcp.getTools();
    if (!inboxTools.every((name) => tools.some((tool) => tool.name === `atomicmail_${name}`))) {
      throw new Error("Missing Atomic Mail tools. Check the connection and the linked inbox key.");
    }
    await run(tools);
  } finally {
    await mcp.disconnect();
  }
}
