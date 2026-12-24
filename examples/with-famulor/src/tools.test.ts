import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  DEFAULT_FAMULOR_MCP_URL,
  FAMULOR_MCP_TOOLSETS,
  buildFamulorMcpHeaders,
  createFamulorMcpConfig,
  getFamulorMcpUrl,
  normalizeToolsets,
} from "./mcp.js";
import {
  addCampaignLeadTool,
  famulorApiTools,
  getAssistantTool,
  listAssistantsTool,
  listCallsTool,
  searchKnowledgeBaseTool,
  startOutboundCallTool,
} from "./tools.js";

const originalFetch = globalThis.fetch;
const originalApiKey = process.env.FAMULOR_API_KEY;
const originalApiBaseUrl = process.env.FAMULOR_API_BASE_URL;
const originalMcpUrl = process.env.FAMULOR_MCP_URL;
const originalToolsets = process.env.FAMULOR_MCP_TOOLSETS;

beforeEach(() => {
  // Keep URL assertions deterministic even if FAMULOR_API_BASE_URL is exported
  // for a white-label deployment. Restored in afterEach.
  Reflect.deleteProperty(process.env, "FAMULOR_API_BASE_URL");
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalApiKey === undefined) Reflect.deleteProperty(process.env, "FAMULOR_API_KEY");
  else process.env.FAMULOR_API_KEY = originalApiKey;

  if (originalApiBaseUrl === undefined) Reflect.deleteProperty(process.env, "FAMULOR_API_BASE_URL");
  else process.env.FAMULOR_API_BASE_URL = originalApiBaseUrl;

  if (originalMcpUrl === undefined) Reflect.deleteProperty(process.env, "FAMULOR_MCP_URL");
  else process.env.FAMULOR_MCP_URL = originalMcpUrl;

  if (originalToolsets === undefined) Reflect.deleteProperty(process.env, "FAMULOR_MCP_TOOLSETS");
  else process.env.FAMULOR_MCP_TOOLSETS = originalToolsets;
});

describe("Famulor MCP configuration", () => {
  it("exposes all 14 Famulor MCP toolsets", () => {
    assert.equal(FAMULOR_MCP_TOOLSETS.length, 14);
    assert.ok(FAMULOR_MCP_TOOLSETS.includes("assistants"));
    assert.ok(FAMULOR_MCP_TOOLSETS.includes("calls"));
    assert.ok(FAMULOR_MCP_TOOLSETS.includes("messaging"));
  });

  it("builds Authorization and optional X-MCP-Toolsets headers", () => {
    const headers = buildFamulorMcpHeaders({
      apiKey: "fam_test_123",
      toolsets: ["assistants", "calls", "knowledge"],
    });

    assert.deepEqual(headers, {
      Authorization: "Bearer fam_test_123",
      "X-MCP-Toolsets": "assistants,calls,knowledge",
    });
  });

  it("normalizes whitespace and empty toolsets", () => {
    assert.equal(normalizeToolsets(" assistants , calls , "), "assistants,calls");
    assert.equal(normalizeToolsets("  ,  "), undefined);
  });

  it("strips trailing slashes on MCP URL and constructs MCPConfiguration", () => {
    assert.equal(getFamulorMcpUrl("https://app.famulor.io/mcp/"), DEFAULT_FAMULOR_MCP_URL);
    const config = createFamulorMcpConfig({ apiKey: "fam_test_123" });
    assert.ok(config);
  });
});

describe("Famulor Platform API v1 tools", () => {
  it("exports 18 typed tools covering core Famulor resources", () => {
    assert.equal(famulorApiTools.length, 18);
  });

  it("returns a helpful error when FAMULOR_API_KEY is missing", async () => {
    Reflect.deleteProperty(process.env, "FAMULOR_API_KEY");
    const result = await listAssistantsTool.execute({ limit: 5 });
    assert.equal(result.success, false);
    assert.match(result.error ?? "", /FAMULOR_API_KEY/);
  });

  it("sends Bearer auth and query parameters on GET requests", async () => {
    process.env.FAMULOR_API_KEY = "fam_unit_key";
    let capturedUrl = "";
    let capturedAuth = "";

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      const headers = init?.headers as Record<string, string>;
      capturedAuth = headers.Authorization;
      return new Response(JSON.stringify({ data: [{ id: "asst-1" }] }), { status: 200 });
    }) as typeof fetch;

    const result = await listAssistantsTool.execute({ limit: 10, offset: 20 });
    assert.equal(result.success, true);
    assert.equal(result.status, 200);
    assert.equal(capturedUrl, "https://app.famulor.io/api/v1/assistants?limit=10&offset=20");
    assert.equal(capturedAuth, "Bearer fam_unit_key");
  });

  it("encodes path parameters safely", async () => {
    process.env.FAMULOR_API_KEY = "fam_unit_key";
    let capturedUrl = "";

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      capturedUrl = String(input);
      return new Response(JSON.stringify({ data: { id: "abc" } }), { status: 200 });
    }) as typeof fetch;

    const result = await getAssistantTool.execute({ assistantId: "abc/123" });
    assert.equal(result.success, true);
    assert.equal(capturedUrl, "https://app.famulor.io/api/v1/assistants/abc%2F123");
  });

  it("formats POST /calls, POST /campaigns/{id}/leads, and POST /knowledge-bases/{id}/search", async () => {
    process.env.FAMULOR_API_KEY = "fam_unit_key";
    const calls: Array<{ url: string; method: string; body: unknown }> = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        method: init?.method ?? "GET",
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      return new Response(JSON.stringify({ data: { ok: true } }), { status: 201 });
    }) as typeof fetch;

    await startOutboundCallTool.execute({
      assistantId: "asst-uuid",
      toNumber: "+4930123456",
      waitForCapacity: true,
      variables: { orderId: "ORD-42" },
    });

    await addCampaignLeadTool.execute({
      campaignId: "camp-uuid",
      phone: "+4915123456789",
      name: "Ada Lovelace",
      customFields: { tier: "enterprise" },
    });

    await searchKnowledgeBaseTool.execute({
      knowledgeBaseId: "kb-uuid",
      query: "What are the support hours?",
    });

    assert.equal(calls.length, 3);
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[1].method, "POST");
    assert.equal(calls[2].method, "POST");
    assert.equal(calls[0].url, "https://app.famulor.io/api/v1/calls");
    assert.deepEqual(calls[0].body, {
      assistant_id: "asst-uuid",
      to_number: "+4930123456",
      wait_for_capacity: true,
      variables: { orderId: "ORD-42" },
    });

    assert.equal(calls[1].url, "https://app.famulor.io/api/v1/campaigns/camp-uuid/leads");
    assert.deepEqual(calls[1].body, {
      phone: "+4915123456789",
      name: "Ada Lovelace",
      custom_fields: { tier: "enterprise" },
    });

    assert.equal(calls[2].url, "https://app.famulor.io/api/v1/knowledge-bases/kb-uuid/search");
    assert.deepEqual(calls[2].body, { query: "What are the support hours?" });
  });

  it("rejects phoneNumberId or lead when waitForCapacity is true without calling the API", async () => {
    process.env.FAMULOR_API_KEY = "fam_unit_key";
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return new Response(JSON.stringify({ data: { ok: true } }), { status: 201 });
    }) as typeof fetch;

    const withPhoneNumber = await startOutboundCallTool.execute({
      assistantId: "asst-uuid",
      toNumber: "+4930123456",
      waitForCapacity: true,
      phoneNumberId: "pn-uuid",
    });
    const withLead = await startOutboundCallTool.execute({
      assistantId: "asst-uuid",
      toNumber: "+4930123456",
      waitForCapacity: true,
      lead: { name: "Ada" },
    });

    assert.equal(withPhoneNumber.success, false);
    assert.match(withPhoneNumber.error ?? "", /waitForCapacity/);
    assert.equal(withLead.success, false);
    assert.equal(fetchCalls, 0);

    // Without waitForCapacity the optional fields are still forwarded.
    let body: unknown;
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      body = init?.body ? JSON.parse(String(init.body)) : undefined;
      return new Response(JSON.stringify({ data: { ok: true } }), { status: 201 });
    }) as typeof fetch;
    const ok = await startOutboundCallTool.execute({
      assistantId: "asst-uuid",
      toNumber: "+4930123456",
      phoneNumberId: "pn-uuid",
      lead: { name: "Ada" },
    });
    assert.equal(ok.success, true);
    assert.deepEqual(body, {
      assistant_id: "asst-uuid",
      to_number: "+4930123456",
      phone_number_id: "pn-uuid",
      lead: { name: "Ada" },
    });
  });

  it("allows listCallsTool page sizes up to 200 while other lists stay capped at 100", () => {
    const callsLimit = listCallsTool.parameters.shape.limit;
    assert.equal(callsLimit.safeParse(200).success, true);
    assert.equal(callsLimit.safeParse(201).success, false);
    assert.equal(listAssistantsTool.parameters.shape.limit.safeParse(101).success, false);
  });

  it("returns a tool-friendly error for empty or malformed FAMULOR_API_BASE_URL", async () => {
    process.env.FAMULOR_API_KEY = "fam_unit_key";
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    for (const baseUrl of [
      "",
      "   ",
      "not a url",
      "ftp://example.com/api",
      "https:",
      "https://",
      "https:///",
      "http://app.famulor.io/api/v1",
    ]) {
      process.env.FAMULOR_API_BASE_URL = baseUrl;
      const result = await listAssistantsTool.execute({});
      assert.equal(result.success, false, baseUrl);
      assert.match(result.error ?? "", /FAMULOR_API_BASE_URL/);
    }
    assert.equal(fetchCalls, 0);
  });

  it("propagates HTTP error status cleanly", async () => {
    process.env.FAMULOR_API_KEY = "fam_unit_key";
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 })) as typeof fetch;

    const result = await listAssistantsTool.execute({});
    assert.equal(result.success, false);
    assert.equal(result.status, 401);
    assert.match(result.error ?? "", /unauthorized/);
  });
});
