import { safeStringify } from "@voltagent/internal";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GmiApiError, GmiSandbox, type GmiSandboxOptions } from "./index";

const CONTROL_URL = "https://console.gmi.test/api/v2";

type Call = {
  method: string;
  url: URL;
  route: string;
  headers: Record<string, string>;
  body?: any;
  signal?: AbortSignal;
};

type Reply = { status?: number; body?: unknown } | Error;
type Route = Reply | Reply[] | ((call: Call) => Reply | Promise<Reply>);

/**
 * A fake GMI Sandbox API keyed by `"METHOD /path"`. An array answers in order and then
 * repeats its last reply; a missing route answers 418.
 */
function fakeGmi(routes: Record<string, Route>) {
  const calls: Call[] = [];
  const queues = new Map<string, Route>(
    Object.entries(routes).map(([key, value]) => [key, Array.isArray(value) ? [...value] : value]),
  );
  const fetchImpl = async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    const route = `${method} ${url.pathname}`;
    const call: Call = {
      method,
      url,
      route,
      headers: { ...(init?.headers as Record<string, string>) },
      body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
      signal: init?.signal ?? undefined,
    };
    calls.push(call);
    const handler = queues.get(route);
    let reply: Reply;
    if (handler === undefined) {
      reply = { status: 418, body: { code: "Test.NoRoute", message: `no route for ${route}` } };
    } else if (typeof handler === "function") {
      reply = await handler(call);
    } else if (Array.isArray(handler)) {
      reply = (handler.length > 1 ? handler.shift() : handler[0]) as Reply;
    } else {
      reply = handler;
    }
    if (reply instanceof Error) {
      throw reply;
    }
    return new Response(reply.body === undefined ? "" : safeStringify(reply.body), {
      status: reply.status ?? 200,
    });
  };
  return {
    fetch: fetchImpl as unknown as typeof fetch,
    calls,
    find: (route: string) => calls.filter((call) => call.route === route),
  };
}

const sandboxView = (state: string, extra: Record<string, unknown> = {}) => ({
  data: { id: "sb-1", state, idc_name: "us-central-iowa16", template_id: "tpl-1", ...extra },
});

const connectReply = (token = "token-1") => ({
  data: {
    id: "sb-1",
    sandbox_key: "sb-key",
    domain: "sandbox.gmi.test",
    sandbox_access_token: token,
    end_at: "2026-12-24T00:00:00Z",
  },
});

const execution = (status: string, extra: Record<string, unknown> = {}) => ({
  body: { execution_id: "ex-1", status, ...extra },
});

const done = (extra: Record<string, unknown> = {}) =>
  execution("succeeded", { exit_code: 0, stdout: "", stderr: "", ...extra });

/**
 * Routes for a sandbox that is created, runs, connects and deletes without trouble.
 */
const happySandbox = (): Record<string, Route> => ({
  "POST /api/v2/sandboxes": { status: 201, body: sandboxView("provisioning") },
  "GET /api/v2/sandboxes/sb-1": { body: sandboxView("running") },
  "POST /api/v2/sandboxes/sb-1/connect": { body: connectReply() },
  "DELETE /api/v2/sandboxes/sb-1": { status: 202, body: sandboxView("deleting") },
});

function makeSandbox(routes: Record<string, Route>, options: GmiSandboxOptions = {}) {
  const api = fakeGmi(routes);
  const sandbox = new GmiSandbox({
    apiKey: "test-key",
    baseUrl: CONTROL_URL,
    templateId: "tpl-1",
    fetch: api.fetch,
    ...options,
  });
  return { api, sandbox };
}

describe("GmiSandbox", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  describe("constructor", () => {
    it("requires a template, a snapshot or an existing sandbox", () => {
      expect(() => new GmiSandbox({ apiKey: "k" })).toThrow(/templateId or snapshotId/);
      expect(() => new GmiSandbox({ apiKey: "k", templateId: "  " })).toThrow(
        /templateId or snapshotId/,
      );
    });

    it("rejects both a template and a snapshot", () => {
      expect(() => new GmiSandbox({ templateId: "tpl-1", snapshotId: "snap-1" })).toThrow(
        /not both/,
      );
    });

    it("accepts a sandboxId alone and makes no request", () => {
      const api = fakeGmi({});
      const sandbox = new GmiSandbox({ sandboxId: "sb-1", fetch: api.fetch });
      expect(sandbox.name).toBe("gmi");
      expect(sandbox.status).toBe("idle");
      expect(api.calls).toHaveLength(0);
    });
  });

  describe("provisioning", () => {
    it("creates the sandbox on first execute, waits until it runs and connects", async () => {
      vi.useFakeTimers();
      const { api, sandbox } = makeSandbox(
        {
          ...happySandbox(),
          "GET /api/v2/sandboxes/sb-1": [
            { body: sandboxView("provisioning") },
            { body: sandboxView("running") },
          ],
          "POST /executions": done({ stdout: "hello\n" }),
        },
        {
          idcName: "us-central-iowa16",
          lifetimeSeconds: 3600,
          metadata: { team: "agents" },
        },
      );

      const pending = sandbox.execute({ command: "echo", args: ["hello"] });
      await vi.advanceTimersByTimeAsync(250);
      const result = await pending;

      expect(result.stdout).toBe("hello\n");
      const [create] = api.find("POST /api/v2/sandboxes");
      expect(create.url.href).toBe(`${CONTROL_URL}/sandboxes`);
      expect(create.headers.Authorization).toBe("Bearer test-key");
      expect(create.headers["Content-Type"]).toBe("application/json");
      expect(create.body).toEqual({
        template_id: "tpl-1",
        idc_name: "us-central-iowa16",
        timeout: 3600,
        metadata: { team: "agents" },
      });
      expect(api.find("GET /api/v2/sandboxes/sb-1")).toHaveLength(2);
      expect(api.find("POST /api/v2/sandboxes/sb-1/connect")[0].body).toEqual({});
      expect(sandbox.status).toBe("ready");
    });

    it("creates from a snapshot", async () => {
      const { api, sandbox } = makeSandbox(
        { ...happySandbox(), "POST /executions": done() },
        { templateId: undefined, snapshotId: "snap-1" },
      );
      await sandbox.execute({ command: "true" });
      expect(api.find("POST /api/v2/sandboxes")[0].body).toEqual({ snapshot_id: "snap-1" });
    });

    it("reads the API key, base URL and IDC from the environment", async () => {
      vi.stubEnv("GMI_SANDBOX_API_KEY", "env-key");
      vi.stubEnv("GMI_SANDBOX_BASE_URL", "https://env.gmi.test/api/v2/");
      vi.stubEnv("GMI_SANDBOX_IDC_NAME", "us-west-1");
      const api = fakeGmi({ ...happySandbox(), "POST /executions": done() });
      const sandbox = new GmiSandbox({ templateId: "tpl-1", fetch: api.fetch });

      await sandbox.execute({ command: "true" });

      const [create] = api.find("POST /api/v2/sandboxes");
      expect(create.url.href).toBe("https://env.gmi.test/api/v2/sandboxes");
      expect(create.headers.Authorization).toBe("Bearer env-key");
      expect(create.body.idc_name).toBe("us-west-1");
    });

    it("uses the official control-plane URL by default", async () => {
      const urls: string[] = [];
      const sandbox = new GmiSandbox({
        apiKey: "k",
        templateId: "tpl-1",
        fetch: (async (input: string | URL | Request) => {
          urls.push(String(input));
          return new Response(safeStringify({ code: "Test", message: "stop" }), { status: 400 });
        }) as typeof fetch,
      });
      await expect(sandbox.execute({ command: "true" })).rejects.toThrow(/stop/);
      expect(urls[0]).toBe("https://console.gmicloud.ai/api/v2/sandboxes");
    });

    it("fails with a helpful message when no API key is set", async () => {
      vi.stubEnv("GMI_SANDBOX_API_KEY", "");
      const api = fakeGmi({});
      const sandbox = new GmiSandbox({ templateId: "tpl-1", fetch: api.fetch });
      await expect(sandbox.execute({ command: "true" })).rejects.toThrow(/GMI_SANDBOX_API_KEY/);
      expect(api.calls).toHaveLength(0);
      expect(sandbox.status).toBe("error");
    });

    it("shares one provisioning between concurrent calls and reuses the sandbox", async () => {
      const { api, sandbox } = makeSandbox({ ...happySandbox(), "POST /executions": done() });
      await Promise.all([
        sandbox.execute({ command: "true" }),
        sandbox.execute({ command: "true" }),
      ]);
      await sandbox.execute({ command: "true" });
      expect(api.find("POST /api/v2/sandboxes")).toHaveLength(1);
      expect(api.find("POST /executions")).toHaveLength(3);
    });

    it("retries rate limits, server and network errors while waiting", async () => {
      vi.useFakeTimers();
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "GET /api/v2/sandboxes/sb-1": [
          { status: 429, body: { code: "RateLimit", message: "slow down" } },
          { status: 503, body: { message: "unavailable" } },
          new TypeError("fetch failed"),
          { body: sandboxView("running") },
        ],
        "POST /executions": done(),
      });
      const pending = sandbox.execute({ command: "true" });
      await vi.advanceTimersByTimeAsync(250 + 500 + 1000);
      await expect(pending).resolves.toMatchObject({ exitCode: 0 });
      expect(api.find("GET /api/v2/sandboxes/sb-1")).toHaveLength(4);
    });

    it("deletes the sandbox and reports why when it fails to start", async () => {
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "GET /api/v2/sandboxes/sb-1": {
          body: sandboxView("failed", {
            failure: { code: "Sandbox.StartFailed", message: "image pull failed" },
          }),
        },
      });
      await expect(sandbox.execute({ command: "true" })).rejects.toThrow(
        "GMI Cloud sandbox sb-1 is failed (Sandbox.StartFailed: image pull failed)",
      );
      expect(api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(1);
      expect(sandbox.status).toBe("error");
    });

    it("reports a deletion without a message", async () => {
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "GET /api/v2/sandboxes/sb-1": {
          body: sandboxView("deleted", { deletion: { code: "Sandbox.Expired" } }),
        },
      });
      await expect(sandbox.execute({ command: "true" })).rejects.toThrow(
        "GMI Cloud sandbox sb-1 is deleted (Sandbox.Expired)",
      );
      expect(api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(1);
    });

    it("reports a sandbox that is being deleted without a reason", async () => {
      const { sandbox } = makeSandbox({
        ...happySandbox(),
        "GET /api/v2/sandboxes/sb-1": { body: sandboxView("deleting") },
      });
      await expect(sandbox.execute({ command: "true" })).rejects.toThrow(
        /^GMI Cloud sandbox sb-1 is deleting$/,
      );
    });

    it("uses the global fetch when none is passed", async () => {
      const api = fakeGmi({ ...happySandbox(), "POST /executions": done({ stdout: "ok" }) });
      vi.stubGlobal("fetch", api.fetch);
      try {
        const sandbox = new GmiSandbox({ apiKey: "k", baseUrl: CONTROL_URL, templateId: "tpl-1" });
        await expect(sandbox.execute({ command: "ls" })).resolves.toMatchObject({ stdout: "ok" });
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it("does not retry an error the API refused", async () => {
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "GET /api/v2/sandboxes/sb-1": { status: 403, body: { message: "forbidden" } },
      });
      await expect(sandbox.execute({ command: "true" })).rejects.toBeInstanceOf(GmiApiError);
      expect(api.find("GET /api/v2/sandboxes/sb-1")).toHaveLength(1);
      expect(api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(1);
    });

    it("gives up after readyTimeoutMs and retries provisioning on the next call", async () => {
      vi.useFakeTimers();
      const { api, sandbox } = makeSandbox(
        {
          ...happySandbox(),
          "GET /api/v2/sandboxes/sb-1": { body: sandboxView("provisioning") },
        },
        { readyTimeoutMs: 1000 },
      );
      const pending = sandbox.execute({ command: "true" });
      const assertion = expect(pending).rejects.toThrow(
        "GMI Cloud sandbox sb-1 is still provisioning after 1 s",
      );
      await vi.advanceTimersByTimeAsync(2000);
      await assertion;
      expect(api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(1);

      const retry = sandbox.execute({ command: "true" });
      const retryAssertion = expect(retry).rejects.toThrow(/still provisioning/);
      await vi.advanceTimersByTimeAsync(2000);
      await retryAssertion;
      expect(api.find("POST /api/v2/sandboxes")).toHaveLength(2);
    });

    it("gives up when transient errors outlast readyTimeoutMs", async () => {
      vi.useFakeTimers();
      const { sandbox } = makeSandbox(
        {
          ...happySandbox(),
          "GET /api/v2/sandboxes/sb-1": { status: 503, body: { message: "unavailable" } },
        },
        { readyTimeoutMs: 600 },
      );
      const pending = sandbox.execute({ command: "true" });
      const assertion = expect(pending).rejects.toThrow(/unavailable/);
      await vi.advanceTimersByTimeAsync(1000);
      await assertion;
    });

    it("fails when connect returns no data-plane token", async () => {
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /api/v2/sandboxes/sb-1/connect": { body: { data: { id: "sb-1" } } },
      });
      await expect(sandbox.execute({ command: "true" })).rejects.toThrow(
        "GMI Cloud connect for sandbox sb-1 returned no data-plane host or token",
      );
      expect(api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(1);
    });

    it("bounds each readiness check by the time left in readyTimeoutMs", async () => {
      const { sandbox } = makeSandbox(
        {
          ...happySandbox(),
          "GET /api/v2/sandboxes/sb-1": (call) =>
            new Promise<Reply>((resolve) => {
              call.signal?.addEventListener("abort", () => resolve(new Error("request timed out")));
            }),
        },
        { readyTimeoutMs: 200 },
      );
      const started = Date.now();
      await expect(sandbox.execute({ command: "true" })).rejects.toThrow("request timed out");
      expect(Date.now() - started).toBeLessThan(5_000);
    });

    it("accepts a fractional readyTimeoutMs", async () => {
      const { sandbox } = makeSandbox(
        { ...happySandbox(), "POST /executions": done() },
        { readyTimeoutMs: 1000.5 },
      );
      await expect(sandbox.execute({ command: "true" })).resolves.toMatchObject({ exitCode: 0 });
    });

    it("attaches to an existing sandbox and resumes it when paused", async () => {
      const { api, sandbox } = makeSandbox(
        {
          "GET /api/v2/sandboxes/sb-1": [
            { body: sandboxView("paused") },
            { body: sandboxView("running") },
          ],
          "POST /api/v2/sandboxes/sb-1/resume": { body: sandboxView("resuming") },
          "POST /api/v2/sandboxes/sb-1/connect": { body: connectReply() },
          "POST /executions": done(),
        },
        { templateId: undefined, sandboxId: "sb-1" },
      );
      await sandbox.execute({ command: "true" });
      expect(api.find("POST /api/v2/sandboxes")).toHaveLength(0);
      expect(api.find("POST /api/v2/sandboxes/sb-1/resume")).toHaveLength(1);

      await sandbox.destroy();
      expect(api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(0);
    });

    it("attaches to a running sandbox without resuming it", async () => {
      const { api, sandbox } = makeSandbox(
        {
          "GET /api/v2/sandboxes/sb-1": { body: sandboxView("running") },
          "POST /api/v2/sandboxes/sb-1/connect": { body: connectReply() },
        },
        { sandboxId: "sb-1" },
      );
      await expect(sandbox.getSandbox()).resolves.toMatchObject({ id: "sb-1" });
      expect(api.find("POST /api/v2/sandboxes/sb-1/resume")).toHaveLength(0);
    });
  });

  describe("execute", () => {
    it("runs the command on the data plane with the sandbox token", async () => {
      const { api, sandbox } = makeSandbox(
        {
          ...happySandbox(),
          "POST /executions": done({ stdout: "out", stderr: "warn", exit_code: 3 }),
        },
        { env: { A: "1", B: "2" }, cwd: "/workspace", user: "agent", defaultTimeoutMs: 1500 },
      );

      const result = await sandbox.execute({
        command: "git commit",
        args: ["-m", "it's done"],
        env: { B: "3", C: undefined as unknown as string },
      });

      expect(result).toMatchObject({
        stdout: "out",
        stderr: "warn",
        exitCode: 3,
        timedOut: false,
        aborted: false,
        stdoutTruncated: false,
        stderrTruncated: false,
      });
      const [call] = api.find("POST /executions");
      expect(call.url.origin).toBe("https://sb-key.sandbox.gmi.test");
      expect(call.url.searchParams.get("wait")).toBe("true");
      expect(call.url.searchParams.get("wait_timeout_seconds")).toBe("2");
      expect(call.headers["X-Access-Token"]).toBe("token-1");
      expect(call.headers.Authorization).toBeUndefined();
      expect(call.body).toEqual({
        action: "exec",
        parameters: {
          command: "git commit -m 'it'\\''s done'",
          envs: { A: "1", B: "3" },
          cwd: "/workspace",
          user: "agent",
          execution_timeout_seconds: 2,
        },
      });
    });

    it("lets a per-call cwd win and omits empty env", async () => {
      const { api, sandbox } = makeSandbox(
        { ...happySandbox(), "POST /executions": done() },
        { cwd: "/workspace" },
      );
      await sandbox.execute({ command: "ls", cwd: "/tmp" });
      const [call] = api.find("POST /executions");
      expect(call.body.parameters).toEqual({
        command: "ls",
        cwd: "/tmp",
        execution_timeout_seconds: 60,
      });
      expect(call.url.searchParams.get("wait_timeout_seconds")).toBe("25");
    });

    it("uses GMI's longest execution timeout when the timeout is disabled", async () => {
      const { api, sandbox } = makeSandbox({ ...happySandbox(), "POST /executions": done() });
      await sandbox.execute({ command: "make", timeoutMs: 0 });
      await sandbox.execute({ command: "make", timeoutMs: 7_200_000 });
      const [disabled, long] = api.find("POST /executions");
      expect(disabled.body.parameters.execution_timeout_seconds).toBe(3600);
      expect(disabled.url.searchParams.get("wait_timeout_seconds")).toBe("25");
      expect(long.body.parameters.execution_timeout_seconds).toBe(3600);
    });

    it("rejects stdin and empty commands without provisioning", async () => {
      const { api, sandbox } = makeSandbox(happySandbox());
      await expect(sandbox.execute({ command: "cat", stdin: "x" })).rejects.toThrow(/stdin/);
      await expect(sandbox.execute({ command: "   " })).rejects.toThrow(
        "Sandbox command is required",
      );
      await expect(sandbox.execute({} as never)).rejects.toThrow("Sandbox command is required");
      expect(api.calls).toHaveLength(0);
    });

    it("polls a command that outlives the synchronous wait", async () => {
      vi.useFakeTimers();
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": { status: 202, ...execution("running") },
        "GET /executions/ex-1": [
          execution("running"),
          execution("succeeded", { exit_code: 0, stdout: "built" }),
        ],
      });
      const pending = sandbox.execute({ command: "make" });
      await vi.advanceTimersByTimeAsync(250 + 500);
      await expect(pending).resolves.toMatchObject({ stdout: "built", exitCode: 0 });
      expect(api.find("GET /executions/ex-1")).toHaveLength(2);
    });

    it("keeps polling through transient errors", async () => {
      vi.useFakeTimers();
      const { sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("pending"),
        "GET /executions/ex-1": [
          { status: 502, body: { message: "bad gateway" } },
          execution("succeeded", { exit_code: 0 }),
        ],
      });
      const pending = sandbox.execute({ command: "make" });
      await vi.advanceTimersByTimeAsync(250 + 500);
      await expect(pending).resolves.toMatchObject({ exitCode: 0 });
    });

    it("surfaces an error GMI refused while polling", async () => {
      vi.useFakeTimers();
      const { sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("running"),
        "GET /executions/ex-1": { status: 404, body: { message: "no such execution" } },
      });
      const pending = sandbox.execute({ command: "make" });
      const assertion = expect(pending).rejects.toThrow(/no such execution/);
      await vi.advanceTimersByTimeAsync(250);
      await assertion;
    });

    it("stops polling a lost execution past its time limit", async () => {
      vi.useFakeTimers();
      const { sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("running"),
        "GET /executions/ex-1": { status: 503, body: { message: "unavailable" } },
      });
      const pending = sandbox.execute({ command: "make", timeoutMs: 0 });
      const assertion = expect(pending).rejects.toThrow(/unavailable/);
      await vi.advanceTimersByTimeAsync(3_600_000 + 62_000);
      await assertion;
    });

    it("stops polling when the execution never ends", async () => {
      vi.useFakeTimers();
      const { sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("running"),
        "GET /executions/ex-1": execution("running"),
      });
      const pending = sandbox.execute({ command: "make", timeoutMs: 0 });
      const assertion = expect(pending).rejects.toThrow(
        "GMI Cloud execution ex-1 is still running past its time limit",
      );
      await vi.advanceTimersByTimeAsync(3_600_000 + 62_000);
      await assertion;
    });

    it("reports GMI's own timeout", async () => {
      const { sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("timed_out", { exit_code: null, stdout: "partial" }),
      });
      await expect(sandbox.execute({ command: "sleep", args: ["100"] })).resolves.toMatchObject({
        stdout: "partial",
        exitCode: null,
        timedOut: true,
        aborted: false,
      });
    });

    it("cancels the command when the call times out", async () => {
      vi.useFakeTimers();
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("running"),
        "GET /executions/ex-1": execution("running"),
        "POST /executions/ex-1/cancel": execution("cancelling", { stdout: "so far" }),
      });
      const pending = sandbox.execute({ command: "sleep", args: ["100"], timeoutMs: 1000 });
      await vi.advanceTimersByTimeAsync(1000);
      await expect(pending).resolves.toMatchObject({
        stdout: "so far",
        exitCode: null,
        timedOut: true,
        aborted: false,
      });
      expect(api.find("POST /executions/ex-1/cancel")).toHaveLength(1);
      expect(api.find("POST /executions")[0].body.parameters.execution_timeout_seconds).toBe(1);
    });

    it("cancels the command when the signal aborts", async () => {
      vi.useFakeTimers();
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("running"),
        "GET /executions/ex-1": execution("running"),
        "POST /executions/ex-1/cancel": { status: 409, body: { message: "already done" } },
      });
      const controller = new AbortController();
      const pending = sandbox.execute({ command: "sleep", signal: controller.signal });
      await vi.advanceTimersByTimeAsync(300);
      controller.abort();
      await expect(pending).resolves.toMatchObject({ aborted: true, timedOut: false });
      expect(api.find("POST /executions/ex-1/cancel")).toHaveLength(1);
    });

    it("cancels a command whose start was still in flight when aborted", async () => {
      let release: (reply: Reply) => void = () => undefined;
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": () =>
          new Promise<Reply>((resolve) => {
            release = resolve;
          }),
        "POST /executions/ex-1/cancel": execution("cancelled"),
      });
      const controller = new AbortController();
      const pending = sandbox.execute({ command: "sleep", signal: controller.signal });
      await vi.waitFor(() => expect(api.find("POST /executions")).toHaveLength(1));
      controller.abort();
      await expect(pending).resolves.toMatchObject({ aborted: true, stdout: "" });

      release(execution("running"));
      await vi.waitFor(() => expect(api.find("POST /executions/ex-1/cancel")).toHaveLength(1));
    });

    it("ignores a start that fails after the call was aborted", async () => {
      let release: (reply: Reply) => void = () => undefined;
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": () =>
          new Promise<Reply>((resolve) => {
            release = resolve;
          }),
      });
      const controller = new AbortController();
      const pending = sandbox.execute({ command: "sleep", signal: controller.signal });
      await vi.waitFor(() => expect(api.find("POST /executions")).toHaveLength(1));
      controller.abort();
      await expect(pending).resolves.toMatchObject({ aborted: true });
      release({ status: 500, body: { message: "boom" } });
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(api.find("POST /executions/ex-1/cancel")).toHaveLength(0);
    });

    it("returns as soon as the signal aborts while the sandbox is still starting", async () => {
      let release: (reply: Reply) => void = () => undefined;
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /api/v2/sandboxes/sb-1/connect": () =>
          new Promise<Reply>((resolve) => {
            release = resolve;
          }),
        "POST /executions": done(),
      });
      const controller = new AbortController();
      const pending = sandbox.execute({ command: "ls", signal: controller.signal });
      await vi.waitFor(() =>
        expect(api.find("POST /api/v2/sandboxes/sb-1/connect")).toHaveLength(1),
      );
      controller.abort();
      await expect(pending).resolves.toMatchObject({ aborted: true, exitCode: null });

      release({ body: connectReply() });
      await expect(sandbox.execute({ command: "ls" })).resolves.toMatchObject({ exitCode: 0 });
      expect(api.find("POST /api/v2/sandboxes")).toHaveLength(1);
      expect(api.find("POST /executions")).toHaveLength(1);
    });

    it("does not start the command again after a 401 once the call has stopped", async () => {
      let release: (reply: Reply) => void = () => undefined;
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": () =>
          new Promise<Reply>((resolve) => {
            release = resolve;
          }),
      });
      const controller = new AbortController();
      const pending = sandbox.execute({ command: "ls", signal: controller.signal });
      await vi.waitFor(() => expect(api.find("POST /executions")).toHaveLength(1));
      controller.abort();
      await expect(pending).resolves.toMatchObject({ aborted: true });

      release({ status: 401, body: { code: "Auth.Unauthorized", message: "unauthorized" } });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(api.find("POST /api/v2/sandboxes/sb-1/connect")).toHaveLength(1);
      expect(api.find("POST /executions")).toHaveLength(1);
    });

    it("does not start the command after a reconnect that outlived the call", async () => {
      let connects = 0;
      let release: (reply: Reply) => void = () => undefined;
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /api/v2/sandboxes/sb-1/connect": () => {
          connects += 1;
          if (connects === 1) {
            return { body: connectReply("token-1") };
          }
          return new Promise<Reply>((resolve) => {
            release = resolve;
          });
        },
        "POST /executions": { status: 401, body: { code: "Auth.Unauthorized", message: "no" } },
      });
      const controller = new AbortController();
      const pending = sandbox.execute({ command: "ls", signal: controller.signal });
      await vi.waitFor(() =>
        expect(api.find("POST /api/v2/sandboxes/sb-1/connect")).toHaveLength(2),
      );
      controller.abort();
      await expect(pending).resolves.toMatchObject({ aborted: true });

      release({ body: connectReply("token-2") });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(api.find("POST /executions")).toHaveLength(1);
    });

    it("does not poll again after the call stopped", async () => {
      vi.useFakeTimers();
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("running"),
        "GET /executions/ex-1": execution("running"),
        "POST /executions/ex-1/cancel": execution("cancelling"),
      });
      const pending = sandbox.execute({ command: "sleep", args: ["100"], timeoutMs: 300 });
      await vi.advanceTimersByTimeAsync(300);
      await expect(pending).resolves.toMatchObject({ timedOut: true });
      const polls = api.find("GET /executions/ex-1").length;
      await vi.advanceTimersByTimeAsync(5_000);
      expect(api.find("GET /executions/ex-1")).toHaveLength(polls);
    });

    it("waits only briefly for GMI to confirm a cancel", async () => {
      vi.useFakeTimers();
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("running", { stdout: "partial" }),
        "GET /executions/ex-1": execution("running", { stdout: "partial" }),
        "POST /executions/ex-1/cancel": () => new Promise<Reply>(() => undefined),
      });
      const pending = sandbox.execute({ command: "sleep", args: ["100"], timeoutMs: 1000 });
      await vi.advanceTimersByTimeAsync(1000 + 5000);
      await expect(pending).resolves.toMatchObject({ timedOut: true, stdout: "partial" });
      expect(api.find("POST /executions/ex-1/cancel")).toHaveLength(1);
    });

    it("returns immediately for an already aborted signal", async () => {
      const { api, sandbox } = makeSandbox(happySandbox());
      const controller = new AbortController();
      controller.abort();
      await expect(
        sandbox.execute({ command: "ls", signal: controller.signal }),
      ).resolves.toMatchObject({ aborted: true, durationMs: 0, exitCode: null });
      expect(api.calls).toHaveLength(0);
    });

    it("does not start a command when aborted during provisioning", async () => {
      const controller = new AbortController();
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /api/v2/sandboxes/sb-1/connect": () => {
          controller.abort();
          return { body: connectReply() };
        },
      });
      await expect(
        sandbox.execute({ command: "ls", signal: controller.signal }),
      ).resolves.toMatchObject({ aborted: true });
      expect(api.find("POST /executions")).toHaveLength(0);
    });

    it("truncates output to maxOutputBytes on codepoint boundaries", async () => {
      const { sandbox } = makeSandbox(
        {
          ...happySandbox(),
          "POST /executions": done({ stdout: "héllo", stderr: "ok", stderr_truncated: true }),
        },
        { maxOutputBytes: 2 },
      );
      await expect(sandbox.execute({ command: "cat" })).resolves.toMatchObject({
        stdout: "h",
        stdoutTruncated: true,
        stderr: "ok",
        stderrTruncated: true,
      });
      await expect(sandbox.execute({ command: "cat", maxOutputBytes: -1 })).resolves.toMatchObject({
        stdout: "",
        stdoutTruncated: true,
      });
    });

    it("explains why GMI could not start the command", async () => {
      const { sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": execution("failed", {
          exit_code: null,
          failure_reason: "cwd_not_found",
        }),
      });
      await expect(sandbox.execute({ command: "ls", cwd: "/nope" })).resolves.toMatchObject({
        exitCode: null,
        stderr: "GMI Cloud could not run the command: cwd_not_found",
      });
    });

    it("hands the output to onStdout and onStderr and ignores their errors", async () => {
      const { sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": done({ stdout: "out", stderr: "" }),
      });
      const onStdout = vi.fn(() => {
        throw new Error("ui broke");
      });
      const onStderr = vi.fn();
      await expect(sandbox.execute({ command: "ls", onStdout, onStderr })).resolves.toMatchObject({
        stdout: "out",
      });
      expect(onStdout).toHaveBeenCalledWith("out");
      expect(onStderr).not.toHaveBeenCalled();
    });

    it("connects again once when GMI re-signed the data-plane token", async () => {
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /api/v2/sandboxes/sb-1/connect": [
          { body: connectReply("token-1") },
          { body: connectReply("token-2") },
        ],
        "POST /executions": (call) =>
          call.headers["X-Access-Token"] === "token-2"
            ? done({ stdout: "ok" })
            : { status: 401, body: { code: "Auth.Unauthorized", message: "unauthorized" } },
      });
      await expect(sandbox.execute({ command: "ls" })).resolves.toMatchObject({ stdout: "ok" });
      expect(api.find("POST /executions")).toHaveLength(2);
      await expect(sandbox.getSandbox()).resolves.toMatchObject({ accessToken: "token-2" });
    });

    it("connects again when a poll hits a re-signed token", async () => {
      vi.useFakeTimers();
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /api/v2/sandboxes/sb-1/connect": [
          { body: connectReply("token-1") },
          { body: connectReply("token-2") },
        ],
        "POST /executions": execution("running"),
        "GET /executions/ex-1": (call) =>
          call.headers["X-Access-Token"] === "token-2"
            ? execution("succeeded", { exit_code: 0, stdout: "done" })
            : { status: 401, body: { code: "Auth.Unauthorized", message: "unauthorized" } },
      });
      const pending = sandbox.execute({ command: "make" });
      await vi.advanceTimersByTimeAsync(250);
      await expect(pending).resolves.toMatchObject({ stdout: "done" });
      expect(api.find("POST /api/v2/sandboxes/sb-1/connect")).toHaveLength(2);
    });

    it("surfaces data-plane errors other than 401", async () => {
      const { sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /executions": {
          status: 400,
          body: { code: "Execution.InvalidRequest", message: "bad user" },
        },
      });
      await expect(sandbox.execute({ command: "ls" })).rejects.toThrow(
        "GMI Cloud POST /executions failed: bad user (Execution.InvalidRequest)",
      );
    });
  });

  describe("lifecycle", () => {
    it("exposes the sandbox and its data plane through getSandbox and getInfo", async () => {
      const { sandbox } = makeSandbox(happySandbox(), { idcName: "us-central-iowa16" });
      expect(sandbox.getInfo()).toEqual({
        provider: "gmi",
        sandboxId: undefined,
        templateId: "tpl-1",
        snapshotId: undefined,
        idcName: "us-central-iowa16",
        state: undefined,
      });

      await expect(sandbox.getSandbox()).resolves.toEqual({
        id: "sb-1",
        dataPlaneUrl: "https://sb-key.sandbox.gmi.test",
        accessToken: "token-1",
        state: "running",
        idcName: "us-central-iowa16",
        templateId: "tpl-1",
        snapshotId: undefined,
        endAt: "2026-12-24T00:00:00Z",
      });
      expect(sandbox.getInfo()).toMatchObject({ sandboxId: "sb-1", state: "running" });
      expect(safeStringify(sandbox.getInfo())).not.toContain("token-1");
      expect(safeStringify(sandbox.getInfo())).not.toContain("test-key");
    });

    it("deletes the sandbox it created on destroy", async () => {
      const { api, sandbox } = makeSandbox(happySandbox());
      await sandbox.getSandbox();
      await sandbox.destroy();
      expect(api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(1);
      expect(sandbox.status).toBe("destroyed");
      expect(sandbox.getInfo()).toMatchObject({ sandboxId: undefined });
    });

    it("does nothing on destroy before any sandbox exists", async () => {
      const { api, sandbox } = makeSandbox(happySandbox());
      await sandbox.destroy();
      expect(api.calls).toHaveLength(0);
      expect(sandbox.status).toBe("destroyed");
    });

    it("swallows delete failures and failed provisioning on destroy", async () => {
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "DELETE /api/v2/sandboxes/sb-1": { status: 500, body: { message: "boom" } },
      });
      await sandbox.getSandbox();
      await expect(sandbox.destroy()).resolves.toBeUndefined();

      const failing = makeSandbox({
        ...happySandbox(),
        "POST /api/v2/sandboxes": { status: 400, body: { message: "no quota" } },
      });
      const pending = failing.sandbox.getSandbox();
      await expect(failing.sandbox.destroy()).resolves.toBeUndefined();
      await expect(pending).rejects.toThrow(/no quota/);
      expect(failing.api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(0);
      expect(api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(1);
    });

    it("deletes a sandbox whose provisioning finished after destroy", async () => {
      let release: (reply: Reply) => void = () => undefined;
      const { api, sandbox } = makeSandbox({
        ...happySandbox(),
        "POST /api/v2/sandboxes/sb-1/connect": () =>
          new Promise<Reply>((resolve) => {
            release = resolve;
          }),
      });
      const pending = sandbox.getSandbox();
      await vi.waitFor(() =>
        expect(api.find("POST /api/v2/sandboxes/sb-1/connect")).toHaveLength(1),
      );
      const destroyed = sandbox.destroy();
      release({ body: connectReply() });
      await destroyed;
      await pending;
      expect(api.find("DELETE /api/v2/sandboxes/sb-1")).toHaveLength(1);
      expect(sandbox.status).toBe("destroyed");
      expect(sandbox.getInfo()).toMatchObject({ sandboxId: undefined });
    });
  });
});

describe("GmiApiError", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  it("keeps the status, code and request ID", async () => {
    const { sandbox } = makeSandbox({
      "POST /api/v2/sandboxes": {
        status: 400,
        body: { code: "Parameter.Invalid", message: "bad timeout", request_id: "req-1" },
      },
    });
    const error = await sandbox.execute({ command: "ls" }).catch((caught) => caught);
    expect(error).toBeInstanceOf(GmiApiError);
    expect(error).toMatchObject({
      name: "GmiApiError",
      status: 400,
      code: "Parameter.Invalid",
      requestId: "req-1",
      message: "GMI Cloud POST /sandboxes failed: bad timeout (Parameter.Invalid)",
    });
  });
});
