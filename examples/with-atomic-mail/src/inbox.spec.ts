import { MCPAuthorizationError, MCPClient } from "@voltagent/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { withInboxTools } from "./inbox.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// Exercise VoltAgent's MCP client and authorization against an in-memory server.
function mockInbox(names: string[]) {
  const calls = vi.fn();
  const fetch = vi.fn<typeof globalThis.fetch>(async (url, init) => {
    const request = new Request(url, init);
    expect(request.url).toBe("https://mcp.atomicmail.ai/mcp");
    expect(request.headers.get("authorization")).toBe("Bearer test-inbox");
    if (request.method !== "POST") return new Response(null, { status: 405 });

    const { id, method, params } = await request.json();
    if (method === "notifications/initialized") return new Response(null, { status: 202 });

    const reply = (result: unknown) => Response.json({ jsonrpc: "2.0", id, result });
    switch (method) {
      case "initialize":
        return reply({
          protocolVersion: params.protocolVersion,
          serverInfo: { name: "test-inbox", version: "1.0" },
          capabilities: { tools: {} },
        });
      case "tools/list":
        return reply({ tools: names.map((name) => ({ name, inputSchema: { type: "object" } })) });
      case "tools/call":
        calls(params.name, params.arguments);
        if (!["read_inbox", "search_messages", "read_message"].includes(params.name)) {
          throw new Error(`Unexpected inbox call: ${params.name}`);
        }
        return reply({ content: [{ type: "text", text: "Delivery update" }] });
      default:
        throw new Error(`Unexpected method: ${method}`);
    }
  });
  vi.stubGlobal("fetch", fetch);
  return { calls, fetch };
}

describe("Atomic Mail inbox", () => {
  it("only exposes read tools and does not read email during discovery", async () => {
    const { calls } = mockInbox([
      "read_inbox",
      "send_email",
      "reply_to_message",
      "search_messages",
      "read_message",
      "new_tool",
    ]);
    await withInboxTools("test-inbox", async (tools) => {
      expect(tools.map((tool) => tool.name).sort()).toEqual([
        "atomicmail_read_inbox",
        "atomicmail_read_message",
        "atomicmail_search_messages",
      ]);
    });
    expect(calls).not.toHaveBeenCalled();
  });

  it.each(["send_email", "reply_to_message"])(
    "blocks %s at execution even if a caller holds the unfiltered tool",
    async (name) => {
      const { calls } = mockInbox(["read_inbox", "read_message", "search_messages", name]);
      // Capture the real client tools before MCPConfiguration filters discovery.
      const discovery = vi.spyOn(MCPClient.prototype, "getAgentTools");
      await withInboxTools("test-inbox", async () => {
        const tools = await discovery.mock.results[0].value;
        await expect(tools[`atomicmail_${name}`].execute({})).rejects.toBeInstanceOf(
          MCPAuthorizationError,
        );
      });
      expect(calls).not.toHaveBeenCalled();
    },
  );

  it("runs a search through the namespaced tool", async () => {
    const { calls } = mockInbox(["read_inbox", "read_message", "search_messages"]);
    await withInboxTools("test-inbox", async (tools) => {
      const search = tools.find((tool) => tool.name === "atomicmail_search_messages");
      expect(await search?.execute?.({ query: "delivery" })).toEqual({
        content: [{ type: "text", text: "Delivery update" }],
      });
    });
    expect(calls).toHaveBeenCalledWith("search_messages", { query: "delivery" });
  });

  it("stops before connecting if the key is blank", async () => {
    const { fetch } = mockInbox([]);
    await expect(withInboxTools(" ", vi.fn())).rejects.toThrow("ATOMIC_MAIL_API_KEY");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("stops before invoking the agent when discovery is incomplete", async () => {
    mockInbox(["read_inbox", "send_email"]);
    const run = vi.fn();
    await expect(withInboxTools("test-inbox", run)).rejects.toThrow("Missing Atomic Mail tools");
    expect(run).not.toHaveBeenCalled();
  });
});
