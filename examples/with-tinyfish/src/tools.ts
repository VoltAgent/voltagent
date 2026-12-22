import { type ToolExecuteOptions, createTool } from "@voltagent/core";
import { safeStringify } from "@voltagent/internal";
import { z } from "zod";

const SEARCH_URL = "https://api.search.tinyfish.ai";
const FETCH_URL = "https://api.fetch.tinyfish.ai";
const SEARCH_TIMEOUT_MS = 30_000;
// Fetch can take up to 120 seconds per request; the API docs advise a 150-second client timeout.
const FETCH_TIMEOUT_MS = 150_000;

function headers(apiKey: string): Record<string, string> {
  return {
    "X-API-Key": apiKey,
    "X-TF-Client-Name": "voltagent",
  };
}

// Stops the request when the agent run is cancelled or the timeout passes.
function requestSignal(timeoutMs: number, options?: ToolExecuteOptions): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  const cancelled = options?.abortController?.signal;
  return cancelled ? AbortSignal.any([cancelled, timeout]) : timeout;
}

function missingKey() {
  return {
    success: false,
    error: "TinyFish API key not configured",
    message: "Set the TINYFISH_API_KEY environment variable.",
  };
}

export const tinyfishSearchTool = createTool({
  name: "tinyfishSearch",
  description:
    "Search the web with TinyFish Search. Returns results with title, URL, snippet and date when known. Use it for current information or to find pages to read with tinyfishFetch.",
  parameters: z.object({
    query: z
      .string()
      .trim()
      .min(1)
      .max(2000)
      .describe("Search query, e.g. 'latest TypeScript release'"),
    location: z
      .string()
      .optional()
      .describe("Two-letter country code for results, e.g. 'US' or 'DE'"),
    language: z.string().optional().describe("Language code for results, e.g. 'en' or 'de'"),
    maxResults: z
      .number()
      .int()
      .min(1)
      .max(10)
      .optional()
      .describe("How many results to return (default: 5)"),
  }),
  execute: async ({ query, location, language, maxResults = 5 }, options) => {
    const apiKey = process.env.TINYFISH_API_KEY;
    if (!apiKey) {
      return missingKey();
    }

    try {
      const params = new URLSearchParams({ query });
      if (location) params.set("location", location);
      if (language) params.set("language", language);

      const response = await fetch(`${SEARCH_URL}?${params}`, {
        headers: headers(apiKey),
        signal: requestSignal(SEARCH_TIMEOUT_MS, options),
      });
      if (!response.ok) {
        throw new Error(
          `TinyFish Search error: ${response.status} ${(await response.text()).slice(0, 500)}`,
        );
      }

      const data = (await response.json()) as {
        results?: { title?: string; url?: string; snippet?: string; date?: string }[];
      };
      const results = (data.results ?? []).slice(0, maxResults).map((item) => ({
        title: item.title ?? "",
        url: item.url ?? "",
        snippet: item.snippet ?? "",
        date: item.date ?? null,
      }));

      return { success: true, query, results };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "TinyFish search failed",
      };
    }
  },
});

export const tinyfishFetchTool = createTool({
  name: "tinyfishFetch",
  description:
    "Read web pages with TinyFish Fetch. Returns each page's title and main text as Markdown, rendering JavaScript-heavy pages in a browser when needed.",
  parameters: z.object({
    urls: z
      .array(
        z
          .string()
          .url()
          .refine((u) => /^https?:\/\//i.test(u), "Only http(s) URLs are supported"),
      )
      .min(1)
      .max(10)
      .describe("One to ten http(s) URLs to read"),
  }),
  execute: async ({ urls }, options) => {
    const apiKey = process.env.TINYFISH_API_KEY;
    if (!apiKey) {
      return missingKey();
    }

    try {
      const response = await fetch(FETCH_URL, {
        method: "POST",
        headers: { ...headers(apiKey), "Content-Type": "application/json" },
        body: safeStringify({ urls, format: "markdown" }),
        signal: requestSignal(FETCH_TIMEOUT_MS, options),
      });
      if (!response.ok) {
        throw new Error(
          `TinyFish Fetch error: ${response.status} ${(await response.text()).slice(0, 500)}`,
        );
      }

      const data = (await response.json()) as {
        results?: { url?: string; title?: string; text?: string }[];
        errors?: { url?: string; error?: string }[];
      };

      return {
        success: true,
        pages: (data.results ?? []).map((page) => ({
          url: page.url ?? "",
          title: page.title ?? "",
          content: page.text ?? "",
        })),
        errors: data.errors ?? [],
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "TinyFish fetch failed",
      };
    }
  },
});
