import { createTool } from "@voltagent/core";
import { z } from "zod";

const organicResultSchema = z.object({
  title: z.string().optional(),
  link: z.string().min(1),
  snippet: z.string().optional(),
});

const searchResponseSchema = z.object({
  organic_results: z.array(z.unknown()).optional(),
  search_metadata: z.object({ status: z.string() }).optional(),
  error: z.string().optional(),
});

export const serpapiSearchTool = createTool({
  name: "serpapiSearch",
  description: "Search the web with SerpApi and return ranked organic results with source links.",
  parameters: z.object({
    query: z.string().trim().min(1).describe("Web search query"),
    engine: z
      .enum(["google_light", "search_index", "google"])
      .optional()
      .describe("SerpApi search engine (default: google_light)"),
    numResults: z
      .number()
      .int()
      .min(1)
      .max(10)
      .optional()
      .describe("Maximum number of results to return (default: 5)"),
  }),
  execute: async ({ query, engine = "google_light", numResults = 5 }) => {
    const apiKey = process.env.SERPAPI_API_KEY;
    if (!apiKey) {
      return { success: false, error: "Set SERPAPI_API_KEY to use SerpApi search." };
    }

    const url = new URL("https://serpapi.com/search.json");
    url.searchParams.set("engine", engine);
    url.searchParams.set("q", query);
    url.searchParams.set("source", "voltagent");
    url.searchParams.set("api_key", apiKey);

    // Report only local error messages and HTTP status codes, never the request URL or raw errors.
    const signal = AbortSignal.timeout(15_000);
    try {
      const response = await fetch(url, { signal, redirect: "error" });
      if (!response.ok) {
        await response.body?.cancel();
        return { success: false, error: `SerpApi search failed (HTTP ${response.status}).` };
      }

      const payload = searchResponseSchema.safeParse(await response.json());
      if (!payload.success) {
        return { success: false, error: "SerpApi returned an unexpected response." };
      }

      const { organic_results: organicResults = [], search_metadata: metadata, error } = payload.data;
      // A successful search can contain an error message when the engine finds no matches.
      if (
        metadata?.status === "Error" ||
        (error && !/hasn't returned any results/i.test(error) && metadata?.status !== "Success")
      ) {
        return { success: false, error: "SerpApi could not complete the search." };
      }

      const results: z.infer<typeof organicResultSchema>[] = [];
      for (const item of organicResults) {
        const result = organicResultSchema.safeParse(item);
        if (result.success) {
          results.push(result.data);
          if (results.length === numResults) break;
        }
      }

      return results.length > 0
        ? { success: true, results }
        : { success: true, results, message: "No organic results found." };
    } catch {
      return {
        success: false,
        error: signal.aborted ? "SerpApi search timed out after 15 seconds." : "SerpApi request failed.",
      };
    }
  },
});
