import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { searchNewsTool, searchWebTool } from "./tools.js";

const image = "data:image/png;base64,iVBORw0KGgo=";
const row = {
  position: 1,
  title: "VoltAgent",
  link: "https://voltagent.dev/",
  domain: "voltagent.dev",
  source: "VoltAgent",
  date: "Dec 28, 2026",
  snippet: "An open source TypeScript framework.",
  favicon: image,
  thumbnail: image,
};
const search_metadata = { status: "Success" };

/** Answers every request with this body instead of calling SearchApi. */
const reply = (body: unknown, status = 200) =>
  mock.method(globalThis, "fetch", async () => Response.json(body, { status }));

const searchWeb = (abortSignal?: AbortSignal) =>
  searchWebTool.execute?.(
    { query: "voltagent" },
    { toolContext: { name: "searchWeb", callId: "1", messages: [], abortSignal } },
  );

beforeEach(() => {
  // Spaces and line breaks around a pasted key are ignored.
  process.env.SEARCHAPI_API_KEY = " test-key\n";
});
afterEach(() => {
  mock.restoreAll();
});

test("sends the request and returns only the fields the agent needs", async () => {
  for (const [tool, engine] of [
    [searchWebTool, "google"],
    [searchNewsTool, "google_news"],
  ] as const) {
    const request = reply({ search_metadata, organic_results: [row] });

    const output = await tool.execute?.({ query: "voltagent", timePeriod: "last_week" });

    const [url, init] = request.mock.calls[0].arguments;
    assert.equal(
      String(url),
      `https://www.searchapi.io/api/v1/search?engine=${engine}&q=voltagent&time_period=last_week`,
    );
    assert.deepEqual(init?.headers, { Authorization: "Bearer test-key" });
    // The images of the row are not in the output, so they never reach the model.
    assert.deepEqual(output, {
      results: [
        {
          title: "VoltAgent",
          url: "https://voltagent.dev/",
          site: "voltagent.dev",
          date: "Dec 28, 2026",
          snippet: "An open source TypeScript framework.",
        },
      ],
    });
  }
});

test("keeps a result that has only a link and skips one without a usable link", async () => {
  reply({
    search_metadata,
    organic_results: [
      { link: row.link, date: null },
      { ...row, link: "about:blank" },
    ],
  });
  assert.deepEqual(await searchWeb(), {
    results: [
      { title: row.link, url: row.link, site: undefined, date: undefined, snippet: undefined },
    ],
  });
});

test("returns an empty list when nothing matches", async () => {
  reply({ search_metadata, error: "Google didn't return any results." });
  assert.deepEqual(await searchWeb(), { results: [] });
});

test("returns a short reason when the search fails", async () => {
  const unreadable = "SearchApi sent an answer this example can't read.";
  const failures: [unknown, number, string][] = [
    [{ error: "x" }, 401, "SearchApi rejected the API key. Check SEARCHAPI_API_KEY in .env."],
    [{ error: "x" }, 429, "SearchApi answered with HTTP 429."],
    [{ search_metadata, error: "x" }, 200, "SearchApi could not complete this search."],
    [{ organic_results: [row] }, 200, unreadable],
    [{ search_metadata, organic_results: [{ title: "No link" }] }, 200, unreadable],
  ];
  for (const [body, status, error] of failures) {
    reply(body, status);
    assert.deepEqual(await searchWeb(), { error });
  }
});

test("stops a search that is cancelled or takes too long", async () => {
  const stopped: unknown[] = [];
  mock.method(globalThis, "fetch", async (_url: URL, init: RequestInit) => {
    stopped.push(init.signal?.aborted);
    throw new Error("stopped");
  });
  assert.deepEqual(await searchWeb(AbortSignal.abort()), { error: "The search was cancelled." });

  mock.method(AbortSignal, "timeout", () => AbortSignal.abort());
  assert.deepEqual(await searchWeb(), { error: "SearchApi did not answer within 30 seconds." });
  assert.deepEqual(stopped, [true, true]);
});

test("makes no request without a usable key or a query", async () => {
  const request = reply({});
  process.env.SEARCHAPI_API_KEY = " ";
  assert.deepEqual(await searchWeb(), {
    error: "SEARCHAPI_API_KEY is not set. Add it to .env and restart the example.",
  });
  process.env.SEARCHAPI_API_KEY = "two words";
  assert.deepEqual(await searchWeb(), {
    error: "SEARCHAPI_API_KEY has characters that an API key can't have. Check .env.",
  });
  assert.equal(request.mock.callCount(), 0);
  assert.equal(searchWebTool.parameters.safeParse({ query: " " }).success, false);
});
