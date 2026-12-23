import { describe, expect, it, vi } from "vitest";
import { GmiApiError, GmiClient, isStatus, isTransientError } from "./client";

function makeClient(response: () => Response) {
  const fetchImpl = vi.fn(async (_input: string | URL | Request, _init?: RequestInit) =>
    response(),
  );
  const client = new GmiClient({
    apiKey: "test-key",
    baseUrl: "https://console.gmi.test/api/v2/",
    fetch: fetchImpl as unknown as typeof fetch,
  });
  return { client, fetchImpl };
}

describe("GmiClient", () => {
  it("sends control-plane calls with the API key and no body when there is none", async () => {
    const { client, fetchImpl } = makeClient(() => new Response("", { status: 202 }));
    await expect(client.control("POST", "/sandboxes/sb-1/pause")).resolves.toEqual({});
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://console.gmi.test/api/v2/sandboxes/sb-1/pause");
    expect(init?.body).toBeUndefined();
    expect(init?.headers).toEqual({
      Accept: "application/json",
      "User-Agent": "@voltagent/sandbox-gmi",
      Authorization: "Bearer test-key",
    });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("sends data-plane calls with the sandbox token and skips undefined query values", async () => {
    const { client, fetchImpl } = makeClient(() => new Response('{"ok":true}'));
    await expect(
      client.data({ url: "https://sb.gmi.test", token: "tok" }, "GET", "/files", {
        query: { path: "/a b", username: undefined },
      }),
    ).resolves.toEqual({ ok: true });
    await client.data({ url: "https://sb.gmi.test", token: "tok" }, "GET", "/files");
    const [[first, init], [second]] = fetchImpl.mock.calls;
    expect(first).toBe("https://sb.gmi.test/files?path=%2Fa+b");
    expect(second).toBe("https://sb.gmi.test/files");
    expect((init?.headers as Record<string, string>)["X-Access-Token"]).toBe("tok");
  });

  it("builds errors from the error field, raw text or the status", async () => {
    const cases: Array<[Response, string]> = [
      [
        new Response('{"error":"quota exceeded"}', { status: 429 }),
        "GMI Cloud GET /sandboxes failed: quota exceeded",
      ],
      [
        new Response("<html>bad gateway</html>", { status: 502 }),
        "GMI Cloud GET /sandboxes failed: <html>bad gateway</html>",
      ],
      [new Response("", { status: 503 }), "GMI Cloud GET /sandboxes failed: HTTP 503"],
      [new Response("[]", { status: 500 }), "GMI Cloud GET /sandboxes failed: []"],
    ];
    for (const [response, message] of cases) {
      const { client } = makeClient(() => response);
      const error = (await client
        .control("GET", "/sandboxes")
        .catch((caught: unknown) => caught)) as GmiApiError;
      expect(error).toBeInstanceOf(GmiApiError);
      expect(error.message).toBe(message);
      expect(error.code).toBeUndefined();
    }
  });

  it("returns undefined for a successful non-JSON body", async () => {
    const { client } = makeClient(() => new Response("plain text"));
    await expect(client.control("GET", "/health")).resolves.toBeUndefined();
  });
});

describe("error helpers", () => {
  it("treats network errors, rate limits and server errors as transient", () => {
    expect(isTransientError(new TypeError("fetch failed"))).toBe(true);
    expect(isTransientError(new GmiApiError(429, "slow down"))).toBe(true);
    expect(isTransientError(new GmiApiError(503, "unavailable"))).toBe(true);
    expect(isTransientError(new GmiApiError(404, "not found"))).toBe(false);
  });

  it("matches API errors by status", () => {
    expect(isStatus(new GmiApiError(401, "unauthorized"), 401)).toBe(true);
    expect(isStatus(new GmiApiError(403, "forbidden"), 401)).toBe(false);
    expect(isStatus(new Error("401"), 401)).toBe(false);
  });
});
