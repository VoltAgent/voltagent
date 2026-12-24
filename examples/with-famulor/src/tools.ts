import { createTool } from "@voltagent/core";
import { z } from "zod";

export const DEFAULT_FAMULOR_API_BASE_URL = "https://app.famulor.io/api/v1";
const FAMULOR_REQUEST_TIMEOUT_MS = 20_000;

export type FamulorQueryParams = Record<string, boolean | number | string | undefined>;

export type FamulorApiResult = {
  success: boolean;
  status?: number;
  data?: unknown;
  error?: string;
};

export function getFamulorApiBaseUrl(): string {
  return (process.env.FAMULOR_API_BASE_URL ?? DEFAULT_FAMULOR_API_BASE_URL).replace(/\/+$/, "");
}

function encodeSegment(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${label} is required.`);
  }
  return encodeURIComponent(trimmed);
}

function appendQueryParams(url: URL, params: FamulorQueryParams): void {
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") {
      continue;
    }
    url.searchParams.set(key, String(value));
  }
}

export async function famulorRequest(
  method: "GET" | "POST",
  path: string,
  options: {
    params?: FamulorQueryParams;
    body?: Record<string, unknown>;
  } = {},
): Promise<FamulorApiResult> {
  const apiKey = process.env.FAMULOR_API_KEY;
  if (!apiKey) {
    return {
      success: false,
      error: "FAMULOR_API_KEY is not set. Add it to .env before calling Famulor API tools.",
    };
  }

  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;

  try {
    const baseUrl = getFamulorApiBaseUrl();
    let url: URL;
    try {
      if (!baseUrl) {
        throw new Error("value is empty");
      }
      // Validate the base URL on its own before appending the path: e.g.
      // "https:" + "/balance" would otherwise parse as https://balance/.
      const base = new URL(baseUrl);
      if (!base.hostname) {
        throw new Error("hostname is missing");
      }
      const isLocalHost = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
      if (base.protocol !== "https:" && !(base.protocol === "http:" && isLocalHost)) {
        throw new Error("protocol must be https (http is only allowed for localhost)");
      }
      url = new URL(`${baseUrl}${path}`);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return {
        success: false,
        error: `FAMULOR_API_BASE_URL is invalid (${reason}). Leave it unset to use ${DEFAULT_FAMULOR_API_BASE_URL}.`,
      };
    }

    if (options.params) {
      appendQueryParams(url, options.params);
    }

    timeout = setTimeout(() => controller.abort(), FAMULOR_REQUEST_TIMEOUT_MS);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    };

    const init: RequestInit = {
      method,
      headers,
      signal: controller.signal,
    };

    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(options.body);
    }

    const response = await fetch(url, init);
    const rawText = await response.text();

    if (!response.ok) {
      return {
        success: false,
        status: response.status,
        error: rawText.slice(0, 500) || `Famulor API request failed with HTTP ${response.status}.`,
      };
    }

    if (!rawText) {
      return { success: true, status: response.status, data: null };
    }

    try {
      return { success: true, status: response.status, data: JSON.parse(rawText) };
    } catch {
      return { success: true, status: response.status, data: rawText };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      error: `Famulor API request error: ${message}`,
    };
  } finally {
    clearTimeout(timeout);
  }
}

const paginationSchema = z.object({
  limit: z.number().int().min(1).max(100).optional().describe("Maximum number of items to return"),
  offset: z.number().int().min(0).optional().describe("Pagination offset"),
});

// GET /calls accepts page sizes up to 200 (other list endpoints cap at 100).
const callsPaginationSchema = paginationSchema.extend({
  limit: z
    .number()
    .int()
    .min(1)
    .max(200)
    .optional()
    .describe("Maximum number of calls to return (1-200)"),
});

export const getBalanceTool = createTool({
  name: "famulor_get_balance",
  description: "Get the current Famulor workspace credit and minute balance.",
  parameters: z.object({}),
  execute: async () => famulorRequest("GET", "/balance"),
});

export const listAssistantsTool = createTool({
  name: "famulor_list_assistants",
  description: "List AI assistants configured in the Famulor workspace.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/assistants", { params: { limit, offset } }),
});

export const getAssistantTool = createTool({
  name: "famulor_get_assistant",
  description: "Get detailed configuration for a single Famulor assistant by UUID.",
  parameters: z.object({
    assistantId: z.string().min(1).describe("Famulor assistant UUID"),
  }),
  execute: async ({ assistantId }) =>
    famulorRequest("GET", `/assistants/${encodeSegment(assistantId, "assistantId")}`),
});

export const listPhoneNumbersTool = createTool({
  name: "famulor_list_phone_numbers",
  description: "List phone numbers provisioned in the Famulor workspace.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/phone-numbers", { params: { limit, offset } }),
});

export const listCallsTool = createTool({
  name: "famulor_list_calls",
  description: "List recent voice calls in the Famulor workspace.",
  parameters: callsPaginationSchema.extend({
    assistantId: z.string().optional().describe("Optional assistant UUID filter"),
    status: z.string().optional().describe("Optional call status filter"),
  }),
  execute: async ({ limit, offset, assistantId, status }) =>
    famulorRequest("GET", "/calls", {
      params: { limit, offset, assistant_id: assistantId, status },
    }),
});

export const getCallTool = createTool({
  name: "famulor_get_call",
  description: "Get full details and transcript for a Famulor call by UUID.",
  parameters: z.object({
    callId: z.string().min(1).describe("Famulor call UUID"),
  }),
  execute: async ({ callId }) => famulorRequest("GET", `/calls/${encodeSegment(callId, "callId")}`),
});

export const startOutboundCallTool = createTool({
  name: "famulor_start_outbound_call",
  description:
    "Start an outbound AI phone call via Famulor. Triggers a real phone call; confirm with the user before invoking.",
  parameters: z.object({
    assistantId: z.string().min(1).describe("Active Famulor assistant UUID"),
    toNumber: z
      .string()
      .min(1)
      .describe("Destination phone number in E.164 format, e.g. +4930123456"),
    phoneNumberId: z
      .string()
      .optional()
      .describe("Optional caller ID phone number UUID (omit when waitForCapacity is true)"),
    waitForCapacity: z
      .boolean()
      .optional()
      .describe("Wait up to 15 minutes for capacity and return a scheduled callback ID if busy"),
    lead: z
      .record(z.unknown())
      .optional()
      .describe("Optional contact context object (omit when waitForCapacity is true)"),
    variables: z
      .record(z.union([z.string(), z.number(), z.boolean()]))
      .optional()
      .describe("Optional per-call scenario variables"),
  }),
  execute: async ({ assistantId, toNumber, phoneNumberId, waitForCapacity, lead, variables }) => {
    // Famulor API v1: "Omit phone_number_id and lead when enabling" wait_for_capacity.
    if (waitForCapacity === true && (phoneNumberId !== undefined || lead !== undefined)) {
      return {
        success: false,
        error:
          "phoneNumberId and lead must be omitted when waitForCapacity is true. Pass call-specific inputs through variables instead.",
      };
    }
    const body: Record<string, unknown> = {
      assistant_id: assistantId,
      to_number: toNumber,
    };
    if (phoneNumberId !== undefined) body.phone_number_id = phoneNumberId;
    if (waitForCapacity !== undefined) body.wait_for_capacity = waitForCapacity;
    if (lead !== undefined) body.lead = lead;
    if (variables !== undefined) body.variables = variables;
    return famulorRequest("POST", "/calls", { body });
  },
});

export const listCampaignsTool = createTool({
  name: "famulor_list_campaigns",
  description: "List outbound campaigns in the Famulor workspace.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/campaigns", { params: { limit, offset } }),
});

export const getCampaignStatsTool = createTool({
  name: "famulor_get_campaign_stats",
  description: "Get delivery and call statistics for a Famulor campaign by UUID.",
  parameters: z.object({
    campaignId: z.string().min(1).describe("Famulor campaign UUID"),
  }),
  execute: async ({ campaignId }) =>
    famulorRequest("GET", `/campaigns/${encodeSegment(campaignId, "campaignId")}/stats`),
});

export const addCampaignLeadTool = createTool({
  name: "famulor_add_campaign_lead",
  description: "Add a lead to a Famulor outbound campaign.",
  parameters: z.object({
    campaignId: z.string().min(1).describe("Famulor campaign UUID"),
    phone: z.string().min(1).describe("Lead phone number in E.164 format, e.g. +4915123456789"),
    name: z.string().optional().describe("Optional lead full name"),
    email: z.string().email().optional().describe("Optional lead email address"),
    customFields: z
      .record(z.unknown())
      .optional()
      .describe("Optional custom fields available to the assistant during the call"),
  }),
  execute: async ({ campaignId, phone, name, email, customFields }) => {
    const body: Record<string, unknown> = { phone };
    if (name !== undefined) body.name = name;
    if (email !== undefined) body.email = email;
    if (customFields !== undefined) body.custom_fields = customFields;
    return famulorRequest("POST", `/campaigns/${encodeSegment(campaignId, "campaignId")}/leads`, {
      body,
    });
  },
});

export const listLeadsTool = createTool({
  name: "famulor_list_leads",
  description: "List audience leads and contacts in the Famulor workspace.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/leads", { params: { limit, offset } }),
});

export const listScheduledCallbacksTool = createTool({
  name: "famulor_list_scheduled_callbacks",
  description: "List scheduled callbacks in the Famulor workspace.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/scheduled-callbacks", { params: { limit, offset } }),
});

export const listKnowledgeBasesTool = createTool({
  name: "famulor_list_knowledge_bases",
  description: "List knowledge bases configured in the Famulor workspace.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/knowledge-bases", { params: { limit, offset } }),
});

export const searchKnowledgeBaseTool = createTool({
  name: "famulor_search_knowledge_base",
  description: "Search a Famulor knowledge base with a natural-language query.",
  parameters: z.object({
    knowledgeBaseId: z.string().min(1).describe("Famulor knowledge base UUID"),
    query: z.string().min(1).max(2000).describe("Natural-language search question"),
  }),
  execute: async ({ knowledgeBaseId, query }) =>
    famulorRequest(
      "POST",
      `/knowledge-bases/${encodeSegment(knowledgeBaseId, "knowledgeBaseId")}/search`,
      { body: { query } },
    ),
});

export const listToolsTool = createTool({
  name: "famulor_list_tools",
  description: "List assistant tools configured in the Famulor workspace.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/tools", { params: { limit, offset } }),
});

export const listWebhooksTool = createTool({
  name: "famulor_list_webhooks",
  description: "List workspace webhooks configured in Famulor.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/webhooks", { params: { limit, offset } }),
});

export const listAutomationsTool = createTool({
  name: "famulor_list_automations",
  description: "List workspace automations in Famulor.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/automations", { params: { limit, offset } }),
});

export const listDashboardsTool = createTool({
  name: "famulor_list_dashboards",
  description: "List analytics dashboards in the Famulor workspace.",
  parameters: paginationSchema,
  execute: async ({ limit, offset }) =>
    famulorRequest("GET", "/dashboards", { params: { limit, offset } }),
});

export const famulorApiTools = [
  getBalanceTool,
  listAssistantsTool,
  getAssistantTool,
  listPhoneNumbersTool,
  listCallsTool,
  getCallTool,
  startOutboundCallTool,
  listCampaignsTool,
  getCampaignStatsTool,
  addCampaignLeadTool,
  listLeadsTool,
  listScheduledCallbacksTool,
  listKnowledgeBasesTool,
  searchKnowledgeBaseTool,
  listToolsTool,
  listWebhooksTool,
  listAutomationsTool,
  listDashboardsTool,
];
