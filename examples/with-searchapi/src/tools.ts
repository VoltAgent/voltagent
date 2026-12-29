import { type ToolExecuteOptions, createTool } from "@voltagent/core";
import { z } from "zod";

const SEARCHAPI_URL = "https://www.searchapi.io/api/v1/search";
const REQUEST_TIMEOUT_MS = 30_000;

const searchParameters = z.object({
  query: z.string().trim().min(1).describe("What to search for, in a few specific words."),
  timePeriod: z
    .enum(["last_hour", "last_day", "last_week", "last_month", "last_year"])
    .optional()
    .describe("Only return results from this period. Leave it out to search all dates."),
});

// A field of an unexpected type is left out instead of dropping the whole result.
const optionalText = z.string().optional().catch(undefined);

// Only these fields reach the model. The rest of a result, such as its images, is dropped.
const resultSchema = z
  .object({
    title: optionalText,
    link: z.string().regex(/^https?:\/\//i),
    domain: optionalText,
    source: optionalText,
    date: optionalText,
    snippet: optionalText,
  })
  .transform(({ title, link, domain, source, date, snippet }) => ({
    title: title || link,
    url: link,
    site: domain || source,
    date,
    snippet,
  }));

const responseSchema = z.object({
  error: z.string().optional(),
  search_metadata: z.object({ status: z.string() }).optional(),
  organic_results: z.array(z.unknown()).optional(),
});

type SearchOutput = { results: z.output<typeof resultSchema>[] } | { error: string };

/**
 * Runs one search and returns its results. Failures come back as a short message, not as a thrown
 * error, so the model can explain them and no stack trace or response body reaches it.
 */
async function search(
  engine: "google" | "google_news",
  { query, timePeriod }: z.output<typeof searchParameters>,
  options?: ToolExecuteOptions,
): Promise<SearchOutput> {
  const apiKey = process.env.SEARCHAPI_API_KEY?.trim();
  if (!apiKey) {
    return { error: "SEARCHAPI_API_KEY is not set. Add it to .env and restart the example." };
  }
  if (!/^[!-~]+$/.test(apiKey)) {
    return { error: "SEARCHAPI_API_KEY has characters that an API key can't have. Check .env." };
  }

  const url = new URL(SEARCHAPI_URL);
  url.searchParams.set("engine", engine);
  url.searchParams.set("q", query);
  if (timePeriod) {
    url.searchParams.set("time_period", timePeriod);
  }

  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const cancelled = options?.toolContext?.abortSignal;

  let status: number;
  let body: string;
  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: cancelled ? AbortSignal.any([cancelled, timeout]) : timeout,
    });
    status = response.status;
    body = await response.text();
  } catch {
    if (cancelled?.aborted) {
      return { error: "The search was cancelled." };
    }
    if (timeout.aborted) {
      return { error: `SearchApi did not answer within ${REQUEST_TIMEOUT_MS / 1000} seconds.` };
    }
    return { error: "Could not reach SearchApi. Check the network connection." };
  }

  if (status === 401) {
    return { error: "SearchApi rejected the API key. Check SEARCHAPI_API_KEY in .env." };
  }
  if (status !== 200) {
    return { error: `SearchApi answered with HTTP ${status}.` };
  }
  return readResults(body);
}

function readResults(body: string): SearchOutput {
  const unreadable = { error: "SearchApi sent an answer this example can't read." };

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return unreadable;
  }

  const response = responseSchema.safeParse(json);
  if (!response.success) {
    return unreadable;
  }

  const { error, search_metadata: metadata, organic_results: rows = [] } = response.data;
  if (error) {
    // A search with no matches is also reported in the error field.
    return /didn't return any results/i.test(error)
      ? { results: [] }
      : { error: "SearchApi could not complete this search." };
  }
  if (metadata?.status !== "Success") {
    return unreadable;
  }

  const results = rows.flatMap((row) => {
    const result = resultSchema.safeParse(row);
    return result.success ? [result.data] : [];
  });
  return rows.length > 0 && results.length === 0 ? unreadable : { results };
}

export const searchWebTool = createTool({
  name: "searchWeb",
  description:
    "Search the web with Google. Use it for facts, documentation, products and background reading.",
  parameters: searchParameters,
  execute: (args, options) => search("google", args, options),
});

export const searchNewsTool = createTool({
  name: "searchNews",
  description:
    "Search news articles with Google News. Use it for recent events, launches and announcements.",
  parameters: searchParameters,
  execute: (args, options) => search("google_news", args, options),
});
