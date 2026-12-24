import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { afterEach, describe, expect, it } from "vitest";
import { MCPClient } from "./index";

// Runs against the real SDK client, unlike index.spec.ts, because the behavior under test lives in its tool cache.
describe("MCPClient tools/list pagination with the real SDK", () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    for (const cleanup of cleanups.splice(0)) await cleanup();
  });

  async function connectedClient(): Promise<MCPClient> {
    const server = new Server({ name: "paged", version: "1.0.0" }, { capabilities: { tools: {} } });
    server.setRequestHandler(ListToolsRequestSchema, async (request) =>
      request.params?.cursor === "page-2"
        ? { tools: [{ name: "second", inputSchema: { type: "object" as const } }] }
        : {
            tools: [
              {
                name: "first",
                inputSchema: { type: "object" as const },
                outputSchema: {
                  type: "object" as const,
                  properties: { value: { type: "number" } },
                  required: ["value"],
                },
              },
            ],
            nextCursor: "page-2",
          },
    );
    // "first" declares an output schema but answers without structured content, which the SDK must reject.
    server.setRequestHandler(CallToolRequestSchema, async () => ({
      content: [{ type: "text" as const, text: "no structured content" }],
    }));

    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);
    const sdkClient = new Client({ name: "test", version: "1.0.0" });
    await sdkClient.connect(clientTransport);
    cleanups.push(async () => {
      await sdkClient.close();
      await server.close();
    });

    const client = new MCPClient({
      clientInfo: { name: "test", version: "1.0.0" },
      server: { type: "http", url: "https://example.com/mcp" },
    });
    Object.assign(client as unknown as object, { client: sdkClient, connected: true });
    return client;
  }

  it("lists the tools of every page", async () => {
    const client = await connectedClient();

    expect(Object.keys(await client.listTools())).toEqual(["first", "second"]);
  });

  it("keeps output-schema validation for tools listed on an earlier page", async () => {
    const client = await connectedClient();
    await client.listTools();

    await expect(client.callTool({ name: "first", arguments: {} })).rejects.toThrow(
      /structured content/i,
    );
  });
});
