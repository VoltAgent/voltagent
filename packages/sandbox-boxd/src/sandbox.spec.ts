import { Workspace } from "@voltagent/core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  class ConflictError extends Error {}
  class NotFoundError extends Error {}

  /** A push queue standing in for the SDK's stdout/stderr iterables. */
  class Queue implements AsyncIterable<Uint8Array> {
    private items: Uint8Array[] = [];
    private waiter?: () => void;
    private done = false;
    push(text: string) {
      this.items.push(new TextEncoder().encode(text));
      this.waiter?.();
    }
    close() {
      this.done = true;
      this.waiter?.();
    }
    async *[Symbol.asyncIterator]() {
      while (true) {
        if (this.items.length > 0) {
          yield this.items.shift() as Uint8Array;
          continue;
        }
        if (this.done) {
          return;
        }
        await new Promise<void>((resolve) => {
          this.waiter = resolve;
        });
        this.waiter = undefined;
      }
    }
  }

  type Script = {
    stdout?: string[];
    stderr?: string[];
    exitCode?: number;
    error?: Error;
    /** Keep running until close() is called. */
    hang?: boolean;
    /** close() settles nothing: wait() and the output never end. */
    deaf?: boolean;
  };

  /** A fake ExecStream that plays a script. */
  class Stream {
    private readonly deaf: boolean;
    stdout = new Queue();
    stderr = new Queue();
    written: string[] = [];
    ended = false;
    closed = false;
    private settle?: { resolve: (code: number) => void; reject: (error: Error) => void };
    private result: Promise<number>;
    constructor(script: Script) {
      this.deaf = script.deaf ?? false;
      this.result = new Promise<number>((resolve, reject) => {
        this.settle = { resolve, reject };
      });
      this.result.catch(() => undefined);
      queueMicrotask(() => {
        for (const chunk of script.stdout ?? []) this.stdout.push(chunk);
        for (const chunk of script.stderr ?? []) this.stderr.push(chunk);
        if (script.hang) {
          return;
        }
        this.finish();
        if (script.error) {
          this.settle?.reject(script.error);
        } else {
          this.settle?.resolve(script.exitCode ?? 0);
        }
      });
    }
    private finish() {
      this.stdout.close();
      this.stderr.close();
    }
    write(data: string) {
      this.written.push(data);
    }
    end() {
      this.ended = true;
    }
    close() {
      if (this.closed) return;
      this.closed = true;
      if (this.deaf) return;
      this.finish();
      this.settle?.reject(new Error("Cancelled on client"));
    }
    wait() {
      return this.result;
    }
    /** End the call with an error, as the server does when it drops it. */
    fail(error: Error) {
      this.finish();
      this.settle?.reject(error);
    }
  }

  const machine = (id: string, status = "running", region: string | null = null) => ({
    id,
    name: `name-${id}`,
    status,
    region,
    org: { id: "org-1", name: "acme" },
  });

  const state = {
    scripts: [] as Script[],
    streams: [] as Stream[],
    execCalls: [] as Array<{ id: string; params: Record<string, unknown> }>,
    clientOptions: [] as Array<Record<string, unknown>>,
    closes: 0,
  };

  const machines = {
    create: vi.fn(async (_params: Record<string, unknown>) => machine("m-1", "pending")),
    get: vi.fn(async (id: string, _opts?: unknown) => machine(id)),
    waitUntilReady: vi.fn(async (id: string, _opts?: unknown) => machine(id)),
    start: vi.fn(async (_id: string, _opts?: unknown) => undefined),
    delete: vi.fn(async (_id: string, _opts?: unknown) => undefined),
    hibernate: vi.fn(async (_id: string, _opts?: unknown) => undefined),
    streamExec: vi.fn((id: string, params: Record<string, unknown>) => {
      state.execCalls.push({ id, params });
      const stream = new Stream(state.scripts.shift() ?? {});
      state.streams.push(stream);
      return stream;
    }),
  };

  class Boxd {
    machines = machines;
    constructor(options: Record<string, unknown> = {}) {
      state.clientOptions.push(options);
    }
    async close() {
      state.closes += 1;
    }
  }

  return { Boxd, ConflictError, NotFoundError, machines, machine, state };
});

vi.mock("@boxd-sh/sdk", () => ({
  Boxd: fake.Boxd,
  ConflictError: fake.ConflictError,
  NotFoundError: fake.NotFoundError,
}));

import { BoxdSandbox } from "./index";

const { machines, state } = fake;

beforeEach(() => {
  vi.clearAllMocks();
  state.scripts = [];
  state.streams = [];
  state.execCalls = [];
  state.clientOptions = [];
  state.closes = 0;
  machines.create.mockImplementation(async () => fake.machine("m-1", "pending"));
  machines.get.mockImplementation(async (id: string) => fake.machine(id));
  machines.waitUntilReady.mockImplementation(async (id: string) => fake.machine(id));
  machines.start.mockImplementation(async () => undefined);
  machines.delete.mockImplementation(async () => undefined);
  machines.hibernate.mockImplementation(async () => undefined);
  vi.unstubAllEnvs();
});

describe("BoxdSandbox", () => {
  it("creates an isolated machine on first use and waits for it", async () => {
    const sandbox = new BoxdSandbox({ org: "acme", region: "fra", readyTimeoutMs: 5000 });
    expect(sandbox.status).toBe("idle");
    expect(machines.create).not.toHaveBeenCalled();

    state.scripts.push({ stdout: ["hi\n"] });
    const result = await sandbox.execute({ command: "echo", args: ["hi"] });

    expect(machines.create).toHaveBeenCalledWith({ org: "acme", region: "fra", isolated: true });
    expect(machines.waitUntilReady).toHaveBeenCalledWith("m-1", { timeout: 5000, region: "fra" });
    expect(result).toMatchObject({ stdout: "hi\n", stderr: "", exitCode: 0, timedOut: false });
    expect(sandbox.status).toBe("ready");
  });

  it("keeps isolation on unless asked, and lets a spec decide", async () => {
    await new BoxdSandbox({ isolated: false }).getSandbox();
    expect(machines.create).toHaveBeenLastCalledWith({ isolated: false });

    await new BoxdSandbox({
      createParams: { isolated: false, name: "box", labels: { team: "a" } },
    }).getSandbox();
    expect(machines.create).toHaveBeenLastCalledWith({
      isolated: false,
      name: "box",
      labels: { team: "a" },
    });

    const spec = { base: { image: "ubuntu" } } as never;
    await new BoxdSandbox({ createParams: { spec } }).getSandbox();
    expect(machines.create).toHaveBeenLastCalledWith({ spec });
  });

  it("reads the org from BOXD_ORG and lets createParams win", async () => {
    vi.stubEnv("BOXD_ORG", "env-org");
    await new BoxdSandbox().getSandbox();
    expect(machines.create).toHaveBeenLastCalledWith({ org: "env-org", isolated: true });

    await new BoxdSandbox({ org: "opt-org", createParams: { org: "param-org" } }).getSandbox();
    expect(machines.create).toHaveBeenLastCalledWith({ org: "param-org", isolated: true });
  });

  it("passes credentials to the client, with clientOptions first", async () => {
    await new BoxdSandbox({
      apiKey: "key-1",
      baseURL: "https://example.test:9443",
      region: "nyc",
    }).getSandbox();
    expect(state.clientOptions.at(-1)).toEqual({
      apiKey: "key-1",
      baseURL: "https://example.test:9443",
      region: "nyc",
    });

    await new BoxdSandbox({
      apiKey: "key-1",
      baseURL: "https://a.test",
      region: "nyc",
      clientOptions: { apiKey: "key-2", baseURL: "https://b.test", region: "fra", timeout: 5 },
    }).getSandbox();
    expect(state.clientOptions.at(-1)).toEqual({
      apiKey: "key-2",
      baseURL: "https://b.test",
      region: "fra",
      timeout: 5,
    });
  });

  it("creates one machine for concurrent calls", async () => {
    const sandbox = new BoxdSandbox();
    await Promise.all([
      sandbox.execute({ command: "true" }),
      sandbox.execute({ command: "true" }),
      sandbox.getSandbox(),
    ]);
    expect(machines.create).toHaveBeenCalledTimes(1);
    expect(state.clientOptions).toHaveLength(1);
  });

  it("retries a failed create on the next call", async () => {
    machines.create.mockRejectedValueOnce(new Error("quota"));
    const sandbox = new BoxdSandbox();
    await expect(sandbox.execute({ command: "true" })).rejects.toThrow("quota");
    expect(sandbox.status).toBe("error");

    await sandbox.execute({ command: "true" });
    expect(machines.create).toHaveBeenCalledTimes(2);
    expect(sandbox.status).toBe("ready");
  });

  it("reuses the created machine when waiting for it failed", async () => {
    machines.waitUntilReady.mockRejectedValueOnce(new Error("not ready in time"));
    const sandbox = new BoxdSandbox();
    await expect(sandbox.execute({ command: "true" })).rejects.toThrow("not ready in time");

    machines.get.mockResolvedValueOnce(fake.machine("m-1", "starting"));
    await sandbox.execute({ command: "true" });
    expect(machines.create).toHaveBeenCalledTimes(1);
    expect(machines.waitUntilReady).toHaveBeenCalledTimes(2);
    expect(state.execCalls.at(-1)?.id).toBe("m-1");
  });

  it("runs the quoted command line with merged env, cwd and closed stdin", async () => {
    const sandbox = new BoxdSandbox({ env: { A: "1", B: "1" }, cwd: "/home/boxd" });
    await sandbox.execute({
      command: "sh -c 'echo $A | wc -c'",
      args: ["extra arg"],
      env: { B: "2", C: undefined as unknown as string },
    });
    expect(state.execCalls.at(-1)).toEqual({
      id: "m-1",
      params: {
        command: "sh -c 'echo $A | wc -c' 'extra arg'",
        env: { A: "1", B: "2" },
        cwd: "/home/boxd",
        closeStdin: true,
      },
    });

    await sandbox.execute({ command: "pwd", cwd: "/tmp" });
    expect(state.execCalls.at(-1)?.params).toMatchObject({ command: "pwd", cwd: "/tmp" });

    await new BoxdSandbox({ region: "nyc" }).execute({ command: "pwd" });
    expect(state.execCalls.at(-1)?.params).toEqual({
      command: "pwd",
      env: undefined,
      cwd: undefined,
      closeStdin: true,
      region: "nyc",
    });
  });

  it("keeps stdout and stderr apart and streams them", async () => {
    const sandbox = new BoxdSandbox();
    const onStdout = vi.fn(() => {
      throw new Error("ui gone");
    });
    const onStderr = vi.fn();
    state.scripts.push({ stdout: ["out1\n", "out2\n"], stderr: ["err\n"], exitCode: 3 });

    const result = await sandbox.execute({ command: "build", onStdout, onStderr });

    expect(result).toMatchObject({
      stdout: "out1\nout2\n",
      stderr: "err\n",
      exitCode: 3,
      timedOut: false,
      aborted: false,
      stdoutTruncated: false,
      stderrTruncated: false,
    });
    expect(onStdout).toHaveBeenCalledTimes(2);
    expect(onStderr).toHaveBeenCalledWith("err\n");
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });

  it("truncates output per stream", async () => {
    const sandbox = new BoxdSandbox({ maxOutputBytes: 4 });
    state.scripts.push({ stdout: ["123456"], stderr: ["ab"] });
    expect(await sandbox.execute({ command: "x" })).toMatchObject({
      stdout: "1234",
      stdoutTruncated: true,
      stderr: "ab",
      stderrTruncated: false,
    });

    state.scripts.push({ stdout: ["123456"] });
    expect(await sandbox.execute({ command: "x", maxOutputBytes: -1 })).toMatchObject({
      stdout: "",
      stdoutTruncated: true,
    });
  });

  it("writes stdin and closes it", async () => {
    const sandbox = new BoxdSandbox();
    await sandbox.execute({ command: "cat", stdin: "hello" });
    expect(state.execCalls.at(-1)?.params).toMatchObject({ closeStdin: false });
    expect(state.streams.at(-1)?.written).toEqual(["hello"]);
    expect(state.streams.at(-1)?.ended).toBe(true);
  });

  it("stops the command on timeout", async () => {
    const sandbox = new BoxdSandbox({ defaultTimeoutMs: 20 });
    state.scripts.push({ stdout: ["started\n"], hang: true });
    const result = await sandbox.execute({ command: "sleep 30" });
    expect(result).toMatchObject({ stdout: "started\n", exitCode: null, timedOut: true });
    expect(state.streams.at(-1)?.closed).toBe(true);
  });

  it("runs without a timeout when it is 0", async () => {
    vi.useFakeTimers();
    try {
      const sandbox = new BoxdSandbox({ defaultTimeoutMs: 20 });
      const result = await sandbox.execute({ command: "true", timeoutMs: 0 });
      expect(result.timedOut).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops the command when the signal aborts", async () => {
    const sandbox = new BoxdSandbox();
    const controller = new AbortController();
    state.scripts.push({ hang: true });
    const pending = sandbox.execute({
      command: "sleep 30",
      signal: controller.signal,
      onStdout: () => undefined,
    });
    await vi.waitFor(() => expect(state.streams).toHaveLength(1));
    controller.abort();
    expect(await pending).toMatchObject({ aborted: true, exitCode: null, timedOut: false });
    expect(state.streams[0].closed).toBe(true);
  });

  it("does nothing for an already aborted signal", async () => {
    const sandbox = new BoxdSandbox();
    const controller = new AbortController();
    controller.abort();
    expect(await sandbox.execute({ command: "true", signal: controller.signal })).toMatchObject({
      aborted: true,
      exitCode: null,
      durationMs: 0,
    });
    expect(machines.create).not.toHaveBeenCalled();
  });

  it("does not run a command aborted while the machine was being created", async () => {
    const controller = new AbortController();
    machines.waitUntilReady.mockImplementationOnce(async (id: string) => {
      controller.abort();
      return fake.machine(id);
    });
    const sandbox = new BoxdSandbox();
    expect(await sandbox.execute({ command: "true", signal: controller.signal })).toMatchObject({
      aborted: true,
    });
    expect(machines.streamExec).not.toHaveBeenCalled();
  });

  it("closes the stream when the signal aborts between start and listen", async () => {
    const controller = new AbortController();
    const streamExec = machines.streamExec.getMockImplementation() as NonNullable<
      ReturnType<typeof machines.streamExec.getMockImplementation>
    >;
    machines.streamExec.mockImplementationOnce((id: string, params: Record<string, unknown>) => {
      controller.abort();
      state.scripts.unshift({ hang: true });
      return streamExec(id, params);
    });
    const sandbox = new BoxdSandbox();
    expect(await sandbox.execute({ command: "true", signal: controller.signal })).toMatchObject({
      aborted: true,
    });
    expect(state.streams.at(-1)?.closed).toBe(true);
  });

  it("requires a command", async () => {
    const sandbox = new BoxdSandbox();
    await expect(sandbox.execute({ command: "   " })).rejects.toThrow(
      "Sandbox command is required",
    );
    await expect(sandbox.execute({} as never)).rejects.toThrow("Sandbox command is required");
  });

  it("starts a stopped machine and runs the command again", async () => {
    const sandbox = new BoxdSandbox();
    await sandbox.getSandbox();
    state.scripts.push({ error: new fake.ConflictError("machine is stopped") }, { stdout: ["ok"] });
    machines.get.mockResolvedValueOnce(fake.machine("m-1", "stopped"));

    const result = await sandbox.execute({ command: "true" });

    expect(machines.start).toHaveBeenCalledWith("m-1", {});
    expect(machines.streamExec).toHaveBeenCalledTimes(2);
    expect(result.stdout).toBe("ok");
  });

  it("does not repeat a command on other errors", async () => {
    const sandbox = new BoxdSandbox();
    state.scripts.push({ error: new fake.ConflictError("busy") });
    await expect(sandbox.execute({ command: "true" })).rejects.toThrow("busy");

    state.scripts.push({ error: new Error("network") });
    await expect(sandbox.execute({ command: "true" })).rejects.toThrow("network");

    machines.get.mockResolvedValue(fake.machine("m-1", "stopped"));
    state.scripts.push({ stdout: ["half"], error: new fake.ConflictError("stopped mid-way") });
    await expect(sandbox.execute({ command: "true" })).rejects.toThrow("stopped mid-way");

    expect(machines.start).not.toHaveBeenCalled();
    expect(machines.streamExec).toHaveBeenCalledTimes(3);
  });

  it("rethrows errors that do not come from the command", async () => {
    const sandbox = new BoxdSandbox();
    machines.streamExec.mockImplementationOnce(() => {
      throw new Error("bad params");
    });
    await expect(sandbox.execute({ command: "true" })).rejects.toThrow("bad params");
  });

  describe("with machineId", () => {
    it("uses the machine without creating one or waiting", async () => {
      const sandbox = new BoxdSandbox({ machineId: " m-9 " });
      await sandbox.execute({ command: "true" });
      expect(machines.create).not.toHaveBeenCalled();
      expect(machines.waitUntilReady).not.toHaveBeenCalled();
      expect(state.execCalls[0].id).toBe("m-9");
    });

    it("starts it when stopped and waits when booting", async () => {
      machines.get.mockResolvedValueOnce(fake.machine("m-9", "stopped"));
      await new BoxdSandbox({ machineId: "m-9" }).getSandbox();
      expect(machines.start).toHaveBeenCalledWith("m-9", {});
      expect(machines.waitUntilReady).toHaveBeenCalledTimes(1);

      machines.get.mockResolvedValueOnce(fake.machine("m-9", "pending"));
      await new BoxdSandbox({ machineId: "m-9" }).getSandbox();
      expect(machines.start).toHaveBeenCalledTimes(1);
      expect(machines.waitUntilReady).toHaveBeenCalledTimes(2);
    });

    it("keeps the machine on destroy by default", async () => {
      const sandbox = new BoxdSandbox({ machineId: "m-9" });
      await sandbox.execute({ command: "true" });
      await sandbox.destroy();
      expect(machines.delete).not.toHaveBeenCalled();
      expect(machines.hibernate).not.toHaveBeenCalled();
      expect(state.closes).toBe(1);
    });

    it("hibernates it when asked", async () => {
      const sandbox = new BoxdSandbox({ machineId: "m-9", onDestroy: "hibernate", region: "fra" });
      await sandbox.destroy();
      expect(machines.hibernate).toHaveBeenCalledWith("m-9", { region: "fra" });
      expect(state.closes).toBe(1);

      const deleted = new BoxdSandbox({ machineId: "m-8", onDestroy: "delete" });
      await deleted.execute({ command: "true" });
      await deleted.destroy();
      expect(machines.delete).toHaveBeenCalledWith("m-8", {});
    });
  });

  describe("destroy", () => {
    it("deletes the machine it created and closes its client", async () => {
      const sandbox = new BoxdSandbox();
      await sandbox.execute({ command: "true" });
      await sandbox.destroy();
      expect(machines.delete).toHaveBeenCalledWith("m-1", {});
      expect(state.closes).toBe(1);
      expect(sandbox.status).toBe("destroyed");

      await sandbox.destroy();
      expect(machines.delete).toHaveBeenCalledTimes(1);
      await expect(sandbox.execute({ command: "true" })).rejects.toThrow(
        "Sandbox has been destroyed",
      );
      await expect(sandbox.getSandbox()).rejects.toThrow("Sandbox has been destroyed");
    });

    it("does nothing when no machine was made", async () => {
      const sandbox = new BoxdSandbox();
      await sandbox.destroy();
      expect(machines.delete).not.toHaveBeenCalled();
      expect(state.closes).toBe(0);
    });

    it("waits for a machine still being created, then deletes it", async () => {
      let release: () => void = () => undefined;
      machines.waitUntilReady.mockImplementationOnce(
        (id: string) =>
          new Promise((resolve) => {
            release = () => resolve(fake.machine(id));
          }),
      );
      const sandbox = new BoxdSandbox();
      const running = sandbox.getSandbox();
      await vi.waitFor(() => expect(machines.waitUntilReady).toHaveBeenCalled());
      const destroying = sandbox.destroy();
      release();
      await destroying;
      await running;
      expect(machines.delete).toHaveBeenCalledWith("m-1", {});
      expect(sandbox.status).toBe("destroyed");
    });

    it("deletes a machine whose wait failed", async () => {
      machines.waitUntilReady.mockRejectedValueOnce(new Error("timeout"));
      const sandbox = new BoxdSandbox();
      await expect(sandbox.getSandbox()).rejects.toThrow("timeout");
      await sandbox.destroy();
      expect(machines.delete).toHaveBeenCalledWith("m-1", {});
    });

    it("keeps or hibernates a created machine when asked", async () => {
      const kept = new BoxdSandbox({ onDestroy: "keep" });
      await kept.getSandbox();
      await kept.destroy();
      expect(machines.delete).not.toHaveBeenCalled();

      const hibernated = new BoxdSandbox({ onDestroy: "hibernate" });
      await hibernated.getSandbox();
      await hibernated.destroy();
      expect(machines.hibernate).toHaveBeenCalledWith("m-1", {});
    });

    it("ignores a machine that is already gone, and reports other failures", async () => {
      machines.delete.mockRejectedValueOnce(new fake.NotFoundError("gone"));
      const first = new BoxdSandbox();
      await first.getSandbox();
      await expect(first.destroy()).resolves.toBeUndefined();

      machines.delete.mockRejectedValueOnce(new Error("permission denied"));
      const second = new BoxdSandbox();
      await second.getSandbox();
      await expect(second.destroy()).rejects.toThrow("permission denied");
      expect(state.closes).toBe(1);
    });

    it("can be called again after a failed delete", async () => {
      machines.delete.mockRejectedValueOnce(new Error("unavailable"));
      const sandbox = new BoxdSandbox();
      await sandbox.getSandbox();
      await expect(sandbox.destroy()).rejects.toThrow("unavailable");
      expect(sandbox.status).toBe("destroyed");
      await expect(sandbox.execute({ command: "true" })).rejects.toThrow(
        "Sandbox has been destroyed",
      );

      await sandbox.destroy();
      expect(machines.delete).toHaveBeenCalledTimes(2);
      expect(state.closes).toBe(1);
      await sandbox.destroy();
      expect(machines.delete).toHaveBeenCalledTimes(2);
    });

    it("shares one delete between concurrent calls", async () => {
      const sandbox = new BoxdSandbox();
      await sandbox.getSandbox();
      await Promise.all([sandbox.destroy(), sandbox.destroy()]);
      expect(machines.delete).toHaveBeenCalledTimes(1);
    });

    it("refuses a command that was waiting for the machine when destroy ran", async () => {
      let release: () => void = () => undefined;
      machines.waitUntilReady.mockImplementationOnce(
        (id: string) =>
          new Promise((resolve) => {
            release = () => resolve(fake.machine(id));
          }),
      );
      const sandbox = new BoxdSandbox();
      const running = sandbox.execute({ command: "true" });
      await vi.waitFor(() => expect(machines.waitUntilReady).toHaveBeenCalled());
      const destroying = sandbox.destroy();
      release();
      await expect(running).rejects.toThrow("Sandbox has been destroyed");
      await destroying;
      expect(machines.streamExec).not.toHaveBeenCalled();
      expect(machines.delete).toHaveBeenCalledWith("m-1", {});
      expect(state.clientOptions).toHaveLength(1);
    });

    it("never closes a client it was given", async () => {
      const client = new fake.Boxd();
      const sandbox = new BoxdSandbox({ client: client as never });
      await sandbox.execute({ command: "true" });
      await sandbox.destroy();
      expect(machines.delete).toHaveBeenCalledWith("m-1", {});
      expect(state.closes).toBe(0);
      expect(state.clientOptions).toHaveLength(1);
    });
  });

  it("returns when a timeout fires on a call that never settles", async () => {
    const sandbox = new BoxdSandbox();
    state.scripts.push({ stdout: ["partial"], deaf: true, hang: true });
    const started = Date.now();
    const result = await sandbox.execute({ command: "sleep 30", timeoutMs: 5 });
    expect(result).toMatchObject({ timedOut: true, exitCode: null, stdout: "partial" });
    expect(state.streams.at(-1)?.closed).toBe(true);
    expect(Date.now() - started).toBeLessThan(4000);
  });

  it("returns when an abort fires on a call that never settles", async () => {
    const sandbox = new BoxdSandbox();
    const controller = new AbortController();
    state.scripts.push({ deaf: true, hang: true });
    const pending = sandbox.execute({ command: "sleep 30", signal: controller.signal });
    await vi.waitFor(() => expect(state.streams).toHaveLength(1));
    controller.abort();
    expect(await pending).toMatchObject({ aborted: true, exitCode: null });
  });

  it("returns at once when aborted while the machine is being created", async () => {
    let release: () => void = () => undefined;
    machines.waitUntilReady.mockImplementationOnce(
      (id: string) =>
        new Promise((resolve) => {
          release = () => resolve(fake.machine(id));
        }),
    );
    const sandbox = new BoxdSandbox();
    const controller = new AbortController();
    const pending = sandbox.execute({ command: "true", signal: controller.signal });
    await vi.waitFor(() => expect(machines.waitUntilReady).toHaveBeenCalled());
    controller.abort();
    expect(await pending).toMatchObject({ aborted: true });
    release();
    await sandbox.destroy();
    expect(machines.streamExec).not.toHaveBeenCalled();
    expect(machines.delete).toHaveBeenCalledWith("m-1", {});
  });

  it("does not open a new client for a command that fails after destroy", async () => {
    const sandbox = new BoxdSandbox();
    state.scripts.push({ hang: true });
    const running = sandbox.execute({ command: "sleep 30" });
    await vi.waitFor(() => expect(state.streams).toHaveLength(1));
    await sandbox.destroy();
    state.streams[0].fail(new fake.ConflictError("machine is gone"));
    await expect(running).rejects.toThrow("Sandbox has been destroyed");
    expect(state.clientOptions).toHaveLength(1);
    expect(machines.start).not.toHaveBeenCalled();
  });

  it("reports no exit code when the call ends without one", async () => {
    const sandbox = new BoxdSandbox();
    state.scripts.push({ exitCode: -1 });
    expect((await sandbox.execute({ command: "true" })).exitCode).toBeNull();
  });

  it("refuses a failed machine", async () => {
    machines.get.mockResolvedValueOnce(fake.machine("m-9", "failed"));
    await expect(new BoxdSandbox({ machineId: "m-9" }).getSandbox()).rejects.toThrow(
      "boxd machine m-9 is failed",
    );
  });

  it("sends every call to the region the machine was created in", async () => {
    machines.create.mockResolvedValueOnce(fake.machine("m-1", "pending", "nyc"));
    const sandbox = new BoxdSandbox({ region: "fra", createParams: { region: "nyc" } });
    await sandbox.execute({ command: "true" });
    await sandbox.destroy();
    expect(machines.create).toHaveBeenCalledWith({ region: "nyc", isolated: true });
    expect(machines.waitUntilReady).toHaveBeenCalledWith("m-1", {
      timeout: 120000,
      region: "nyc",
    });
    expect(state.execCalls[0].params.region).toBe("nyc");
    expect(machines.delete).toHaveBeenCalledWith("m-1", { region: "nyc" });
  });

  it("falls back to the requested region when the machine does not name one", async () => {
    const sandbox = new BoxdSandbox({ createParams: { region: "nyc" } });
    await sandbox.execute({ command: "true" });
    expect(state.execCalls[0].params.region).toBe("nyc");
  });

  it("describes itself", async () => {
    vi.stubEnv("BOXD_ORG", "");
    const sandbox = new BoxdSandbox({ region: "fra" });
    expect(sandbox.name).toBe("boxd");
    expect(sandbox.getInfo()).toEqual({
      provider: "boxd",
      status: "idle",
      machineId: undefined,
      machineName: undefined,
      region: "fra",
      org: undefined,
    });
    expect(sandbox.getInstructions()).toContain("/home/boxd");

    const { client, machine } = await sandbox.getSandbox();
    expect(client).toBeInstanceOf(fake.Boxd);
    expect(machine.id).toBe("m-1");
    expect(sandbox.getInfo()).toEqual({
      provider: "boxd",
      status: "ready",
      machineId: "m-1",
      machineName: "name-m-1",
      region: "fra",
      org: "acme",
    });

    expect(new BoxdSandbox({ machineId: "m-9" }).getInfo().machineId).toBe("m-9");
  });

  it("runs through a VoltAgent workspace", async () => {
    const workspace = new Workspace({ sandbox: new BoxdSandbox() });
    state.scripts.push({ stdout: ["Linux\n"] });
    const result = await workspace.sandbox?.execute({ command: "uname -s" });
    expect(result).toMatchObject({ stdout: "Linux\n", exitCode: 0 });
    expect(state.execCalls[0].params.command).toBe("uname -s");
    await workspace.destroy();
    expect(machines.delete).toHaveBeenCalledWith("m-1", {});
  });
});
