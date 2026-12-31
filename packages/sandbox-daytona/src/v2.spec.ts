import { setTimeout as delay } from "node:timers/promises";
import { Daytona } from "@daytona/sdk";
import {
  ClientTimeoutError,
  ConflictError,
  ConnectionError,
  type CreateSandboxOptions,
  InternalServerError,
  LimitExceededError,
  NotFoundError,
  type ProcessHandle,
  type ProcessService,
  ProcessStartFailedError,
  ProcessTerminalError,
  QueueTimeoutError,
  RateLimitError,
  type Sandbox,
  SandboxCreateConnectionError,
  SandboxCreateRequestTimeoutError,
  SandboxNotRunningError,
  type SandboxState,
  SandboxTerminalStateError,
  SandboxWakingError,
  ServiceUnavailableError,
  type StreamLogEvent,
  type WaitResult,
} from "@daytona/sdk/v2";
import { type Mock, beforeEach, describe, expect, it, vi } from "vitest";
import { DaytonaSandbox, type DaytonaSandboxOptions } from "./v2";

vi.mock("node:timers/promises", () => ({ setTimeout: vi.fn(async () => undefined) }));

type SandboxApi = Pick<
  Sandbox,
  "id" | "refreshData" | "resume" | "start" | "startPending" | "stop" | "wait"
> & { process: Pick<ProcessService, "start">; state: SandboxState };

type HandleApi = Pick<ProcessHandle, "closeStdin" | "kill" | "streamLogs" | "wait" | "writeStdin">;

const log = (channel: "stdout" | "stderr", data: string, cursor = "c"): StreamLogEvent => ({
  type: "log",
  cursor,
  frame: { cursor, channel, data, timestampMs: 0 },
});

const ended = (result: WaitResult): StreamLogEvent => ({ type: "state", cursor: "end", result });

const exited = (exitCode = 0): StreamLogEvent => ended({ reason: "exited", exitCode });

/** A followed log: `eof` is its last event, unless the connection breaks (`cut`) before it. */
async function* stream(
  events: StreamLogEvent[],
  cut?: Promise<never>,
): AsyncIterable<StreamLogEvent> {
  yield* events;
  await cut;
  yield { type: "eof", cursor: "eof" };
}

const untilAborted = (signal?: AbortSignal): Promise<never> =>
  new Promise((_, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
    }
    signal?.addEventListener("abort", () => reject(signal.reason));
  });

const fakeHandle = (events: StreamLogEvent[] = [exited()]) => ({
  closeStdin: vi.fn<HandleApi["closeStdin"]>(async () => undefined),
  kill: vi.fn<HandleApi["kill"]>(async () => undefined),
  streamLogs: vi.fn<HandleApi["streamLogs"]>(() => stream(events)),
  wait: vi.fn<HandleApi["wait"]>(async () => ({ reason: "exited", exitCode: 0 })),
  writeStdin: vi.fn<HandleApi["writeStdin"]>(async () => undefined),
});

const asHandle = (handle: HandleApi) => handle as unknown as ProcessHandle;

class FakeSandbox implements SandboxApi {
  startPending = false;
  process = { start: vi.fn<ProcessService["start"]>(async () => asHandle(fakeHandle())) };
  refreshData = vi.fn<SandboxApi["refreshData"]>(async () => undefined);
  resume = vi.fn<SandboxApi["resume"]>(async () => this.become("started"));
  start = vi.fn<SandboxApi["start"]>(async () => this.become("started"));
  stop = vi.fn<SandboxApi["stop"]>(async () => this.become("stopped"));
  wait: Mock<SandboxApi["wait"]> = vi.fn(async () => {
    this.become("started");
    return asSandbox(this);
  });

  constructor(
    readonly id = "sbx_1",
    public state: SandboxState = "started",
  ) {}

  become(state: SandboxState): void {
    this.state = state;
  }
}

const asSandbox = (sandbox: SandboxApi): Sandbox => sandbox as unknown as Sandbox;

const create =
  vi.fn<(image: string | undefined, options: CreateSandboxOptions) => Promise<Sandbox>>();
const deleteById = vi.fn<(id: string) => Promise<void>>();
const close = vi.fn(async () => undefined);

const created = (sandbox: FakeSandbox, options?: DaytonaSandboxOptions) => {
  create.mockResolvedValue(asSandbox(sandbox));
  return new DaytonaSandbox({ apiKey: "key", ...options });
};

const notRunning = () => new SandboxNotRunningError("sandbox not running", { statusCode: 409 });

beforeEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  create.mockReset();
  deleteById.mockReset().mockResolvedValue(undefined);
  close.mockClear();
  vi.mocked(delay).mockReset().mockResolvedValue(undefined);
  vi.spyOn(Daytona.prototype, "v2", "get").mockReturnValue({
    create,
    delete: deleteById,
  } as unknown as Daytona["v2"]);
  vi.spyOn(Daytona.prototype, "close").mockImplementation(close);
});

describe("creating the sandbox", () => {
  it("stops an idle sandbox and keeps its disk by default", async () => {
    await created(new FakeSandbox()).execute({ command: "ls" });

    expect(create).toHaveBeenCalledExactlyOnceWith(undefined, {
      persistent: true,
      lifecyclePolicy: {
        timeoutSeconds: 86_400,
        onTimeout: "stop",
        idleExpirySeconds: 900,
        onIdleTimeout: "stop",
      },
      createTimeoutSeconds: 120,
      waitSeconds: 0,
      idempotencyKey: expect.any(String),
    });
  });

  it("passes createParams on and fills in what they leave out", async () => {
    const sandbox = created(new FakeSandbox(), {
      createTimeoutSeconds: 30,
      createParams: {
        image: "my-image",
        name: "tenant-1",
        region: "eu",
        persistent: false,
        lifecyclePolicy: { timeoutSeconds: 3600 },
      },
    });
    await sandbox.execute({ command: "ls" });

    expect(create).toHaveBeenCalledExactlyOnceWith("my-image", {
      name: "tenant-1",
      region: "eu",
      persistent: false,
      lifecyclePolicy: {
        timeoutSeconds: 3600,
        onTimeout: "delete",
        idleExpirySeconds: 900,
        onIdleTimeout: "delete",
      },
      createTimeoutSeconds: 30,
      waitSeconds: 0,
      idempotencyKey: undefined,
    });
  });

  it("sends no idle action when the idle timeout is turned off", async () => {
    const lifecyclePolicy = { idleExpirySeconds: -1 };
    await created(new FakeSandbox(), { createParams: { lifecyclePolicy } }).execute({
      command: "ls",
    });

    expect(create.mock.calls[0][1].lifecyclePolicy).toMatchObject({
      idleExpirySeconds: -1,
      onIdleTimeout: undefined,
    });
  });

  it("creates one sandbox for commands that arrive together", async () => {
    const fake = new FakeSandbox("sbx_1", "creating");
    const sandbox = created(fake);
    await Promise.all([sandbox.execute({ command: "ls" }), sandbox.execute({ command: "ls" })]);
    await sandbox.execute({ command: "ls" });

    expect(create).toHaveBeenCalledOnce();
    expect(fake.start).not.toHaveBeenCalled();
    expect(fake.wait).toHaveBeenCalledExactlyOnceWith({ until: "started", timeoutSeconds: 130 });
  });

  it("deletes a sandbox that found no capacity in time and reports a queue timeout", async () => {
    const queued = new FakeSandbox("sbx_queued", "queued");
    queued.wait.mockRejectedValue(
      new SandboxTerminalStateError("sbx_queued", "error", {
        rawState: "failed",
        reason: "queue_timed_out",
        operation: "wait",
      }),
    );
    const sandbox = created(queued);

    await expect(sandbox.execute({ command: "ls" })).rejects.toBeInstanceOf(QueueTimeoutError);
    expect(deleteById).toHaveBeenCalledExactlyOnceWith("sbx_queued");
    expect(create).toHaveBeenCalledOnce();

    create.mockResolvedValue(asSandbox(new FakeSandbox("sbx_2")));
    await expect(sandbox.execute({ command: "ls" })).resolves.toMatchObject({ exitCode: 0 });
  });

  it("deletes a sandbox when the wait for it fails", async () => {
    const booting = new FakeSandbox("sbx_booting", "creating");
    booting.wait.mockRejectedValue(new ConnectionError("network down"));

    await expect(created(booting).execute({ command: "ls" })).rejects.toThrow("network down");
    expect(deleteById).toHaveBeenCalledExactlyOnceWith("sbx_booting");
  });

  it("does not retry when a limit is reached", async () => {
    create.mockRejectedValue(new LimitExceededError("too many queued sandboxes"));

    await expect(new DaytonaSandbox().execute({ command: "ls" })).rejects.toBeInstanceOf(
      LimitExceededError,
    );
    expect(create).toHaveBeenCalledOnce();
    expect(deleteById).not.toHaveBeenCalled();
  });

  it("repeats a create that Daytona refuses for now", async () => {
    create
      .mockRejectedValueOnce(new ServiceUnavailableError("no runner free"))
      .mockRejectedValueOnce(new RateLimitError("slow down", { retryAfterSeconds: 7 }));
    await created(new FakeSandbox()).execute({ command: "ls" });

    expect(create).toHaveBeenCalledTimes(3);
    expect(new Set(create.mock.calls.map(([, options]) => options.idempotencyKey)).size).toBe(1);
    expect(vi.mocked(delay).mock.calls.map(([ms]) => ms)).toEqual([1000, 7000]);
  });

  it("counts the time of refused creates towards createTimeoutSeconds", async () => {
    vi.useFakeTimers();
    vi.mocked(delay).mockImplementation(async (ms) => {
      vi.setSystemTime(Date.now() + Number(ms));
    });
    create.mockRejectedValueOnce(new RateLimitError("slow down", { retryAfterSeconds: 100 }));
    const queued = new FakeSandbox("sbx_queued", "queued");
    await created(queued).execute({ command: "ls" });

    expect(queued.wait).toHaveBeenCalledExactlyOnceWith({ until: "started", timeoutSeconds: 30 });
  });

  it("gives up on refused creates after createTimeoutSeconds", async () => {
    create.mockRejectedValue(new ServiceUnavailableError("no runner free"));
    const sandbox = new DaytonaSandbox({ createTimeoutSeconds: 1 });

    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow("no runner free");
    expect(create).toHaveBeenCalledOnce();
  });

  it("lets destroy() delete a sandbox that could not be deleted after a failed start", async () => {
    const booting = new FakeSandbox("sbx_booting", "creating");
    booting.wait.mockRejectedValue(new ConnectionError("network down"));
    deleteById.mockRejectedValueOnce(new ConnectionError("network down"));
    const sandbox = created(booting);

    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow("network down");
    expect(deleteById).toHaveBeenCalledOnce();
    await sandbox.destroy();
    await sandbox.destroy();
    expect(deleteById.mock.calls).toEqual([["sbx_booting"], ["sbx_booting"]]);
  });

  it("asks for the same sandbox again after the reply to a create was lost", async () => {
    create.mockRejectedValueOnce(new SandboxCreateConnectionError("key", "socket hang up"));
    const sandbox = created(new FakeSandbox());

    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow();
    await sandbox.execute({ command: "ls" });

    const [first, second] = create.mock.calls.map(([, options]) => options.idempotencyKey);
    expect(second).toBe(first);
  });

  it("lets destroy() delete a sandbox whose create reply was lost", async () => {
    create.mockRejectedValueOnce(new SandboxCreateConnectionError("key", "socket hang up"));
    const lost = new FakeSandbox("sbx_lost", "creating");
    const sandbox = created(lost);
    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow("socket hang up");

    create.mockRejectedValueOnce(new SandboxCreateRequestTimeoutError("key"));
    await expect(sandbox.destroy()).rejects.toBeInstanceOf(SandboxCreateRequestTimeoutError);
    await sandbox.destroy();

    expect(create).toHaveBeenCalledTimes(3);
    expect(create.mock.calls[1]).toEqual(create.mock.calls[0]);
    expect(create.mock.calls[2]).toEqual(create.mock.calls[0]);
    expect(deleteById).toHaveBeenCalledExactlyOnceWith("sbx_lost");
  });

  it("does not repeat a lost create after the next command found its sandbox", async () => {
    create.mockRejectedValueOnce(new SandboxCreateConnectionError("key", "socket hang up"));
    const sandbox = created(new FakeSandbox());
    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow("socket hang up");
    await sandbox.execute({ command: "ls" });
    await sandbox.destroy();

    expect(create).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["has failed", new SandboxTerminalStateError("sbx_failed", "error"), [["sbx_failed"]]],
    ["never existed", new NotFoundError("image not found"), []],
  ])("ends destroy() when the sandbox of a lost create %s", async (_, answer, deleted) => {
    create.mockRejectedValueOnce(new SandboxCreateConnectionError("key", "socket hang up"));
    create.mockRejectedValueOnce(answer);
    const sandbox = new DaytonaSandbox({ createParams: { name: "tenant-1" } });
    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow("socket hang up");
    await sandbox.destroy();
    await sandbox.destroy();

    expect(create).toHaveBeenCalledTimes(2);
    expect(deleteById.mock.calls).toEqual(deleted);
  });

  it("starts the stopped sandbox that a name leads back to", async () => {
    const existing = new FakeSandbox("sbx_1", "stopped");
    await created(existing, { createParams: { name: "tenant-1" } }).execute({ command: "ls" });

    expect(existing.start).toHaveBeenCalledExactlyOnceWith({
      queueTimeoutSeconds: 120,
      timeoutSeconds: 130,
    });
    expect(existing.process.start).toHaveBeenCalledOnce();
  });

  it("keeps a named sandbox when it cannot be started in time", async () => {
    const existing = new FakeSandbox("sbx_1", "stopped");
    existing.start.mockRejectedValue(
      new QueueTimeoutError("sbx_1", "stopped", { operation: "start" }),
    );
    const sandbox = created(existing, { createParams: { name: "tenant-1" } });

    await expect(sandbox.execute({ command: "ls" })).rejects.toBeInstanceOf(QueueTimeoutError);
    expect(deleteById).not.toHaveBeenCalled();
  });

  it("deletes a named sandbox that failed, because its name would return it forever", async () => {
    create.mockRejectedValue(new SandboxTerminalStateError("sbx_failed", "error"));
    deleteById.mockRejectedValueOnce(new ConnectionError("network down"));
    const sandbox = new DaytonaSandbox({ createParams: { name: "tenant-1" } });

    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow("sbx_failed");
    expect(deleteById).toHaveBeenCalledExactlyOnceWith("sbx_failed");
    await sandbox.destroy();
    expect(deleteById).toHaveBeenCalledTimes(2);
  });
});

describe("running a command", () => {
  const run = (handle: HandleApi, options?: DaytonaSandboxOptions) => {
    const fake = new FakeSandbox();
    fake.process.start.mockResolvedValue(asHandle(handle));
    return { fake, sandbox: created(fake, options) };
  };

  it("quotes the arguments and passes cwd, env and the deadline", async () => {
    const { fake, sandbox } = run(fakeHandle(), { cwd: "/app", env: { A: "1", B: "1" } });
    await sandbox.execute({ command: "echo", args: ["a b", "$HOME"], env: { B: "2" } });
    await sandbox.execute({ command: "echo;id" });
    await sandbox.execute({ command: "pwd", cwd: "/tmp", timeoutMs: 1500 });
    await sandbox.execute({ command: "pwd", timeoutMs: 0 });

    expect(fake.process.start.mock.calls).toEqual([
      [
        "echo 'a b' '$HOME'",
        { cwd: "/app", env: { A: "1", B: "2" }, executionTimeoutSeconds: 60, stdin: "closed" },
      ],
      ["'echo;id'", expect.anything()],
      ["pwd", expect.objectContaining({ cwd: "/tmp", executionTimeoutSeconds: 1.5 })],
      ["pwd", expect.objectContaining({ cwd: "/app", executionTimeoutSeconds: 0 })],
    ]);
  });

  it("returns stdout, stderr and the exit code, and streams the output", async () => {
    const onStdout = vi.fn();
    const onStderr = vi.fn(() => {
      throw new Error("broken callback");
    });
    const { sandbox } = run(
      fakeHandle([log("stdout", "a"), log("stderr", "x"), log("stdout", "b"), exited(3)]),
    );

    await expect(sandbox.execute({ command: "make", onStdout, onStderr })).resolves.toEqual({
      stdout: "ab",
      stderr: "x",
      exitCode: 3,
      signal: undefined,
      durationMs: expect.any(Number),
      timedOut: false,
      aborted: false,
      stdoutTruncated: false,
      stderrTruncated: false,
    });
    expect(onStdout.mock.calls).toEqual([["a"], ["b"]]);
    expect(onStderr.mock.calls).toEqual([["x"]]);
  });

  it("ends with the command, not with the background process it leaves behind", async () => {
    vi.useFakeTimers();
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(({ signal } = {}) =>
      stream([log("stdout", "started\n"), exited()], untilAborted(signal)),
    );
    const running = run(handle).sandbox.execute({ command: "./serve.sh" });
    await vi.advanceTimersByTimeAsync(1000);

    await expect(running).resolves.toMatchObject({
      stdout: "started\n",
      exitCode: 0,
      stdoutTruncated: false,
    });
    expect(handle.kill).not.toHaveBeenCalled();
  });

  it("collects output that follows the reported end", async () => {
    const { sandbox } = run(fakeHandle([exited(1), log("stderr", "fatal\n")]));

    await expect(sandbox.execute({ command: "make" })).resolves.toMatchObject({
      stderr: "fatal\n",
      exitCode: 1,
      stderrTruncated: false,
    });
  });

  it("returns the result when the connection drops after the end", async () => {
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(() =>
      stream([log("stdout", "a"), exited(3)], Promise.reject(new ConnectionError("dropped"))),
    );

    await expect(run(handle).sandbox.execute({ command: "make" })).resolves.toMatchObject({
      stdout: "a",
      exitCode: 3,
      stdoutTruncated: true,
    });
    expect(handle.streamLogs).toHaveBeenCalledOnce();
  });

  it("reports a command that the deadline stopped, with its output", async () => {
    const { sandbox } = run(
      fakeHandle([log("stdout", "begin\n"), ended({ reason: "timed_out", signal: "KILL" })]),
    );

    await expect(sandbox.execute({ command: "sleep", args: ["99"] })).resolves.toMatchObject({
      stdout: "begin\n",
      exitCode: null,
      signal: "SIGKILL",
      timedOut: true,
      aborted: false,
    });
  });

  it("stops the command when the signal aborts", async () => {
    const controller = new AbortController();
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(({ signal } = {}) =>
      stream([log("stdout", "begin\n")], untilAborted(signal)),
    );
    const { sandbox } = run(handle);
    const onStdout = () => controller.abort();

    await expect(
      sandbox.execute({ command: "sleep", args: ["99"], signal: controller.signal, onStdout }),
    ).resolves.toMatchObject({ stdout: "begin\n", exitCode: null, timedOut: false, aborted: true });
    expect(handle.kill).toHaveBeenCalledExactlyOnceWith({
      signal: "TERM",
      escalateAfterSeconds: 1,
    });
  });

  it("reports an aborted command that it could not stop", async () => {
    const controller = new AbortController();
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(({ signal } = {}) =>
      stream([log("stdout", "begin\n")], untilAborted(signal)),
    );
    const { sandbox } = run(handle);
    const abort = { signal: controller.signal, onStdout: () => controller.abort() };

    handle.kill.mockRejectedValueOnce(new ConnectionError("network down"));
    await expect(sandbox.execute({ command: "sleep", ...abort })).rejects.toThrow("network down");
  });

  it("does not mind that an aborted command has already ended", async () => {
    const controller = new AbortController();
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(({ signal } = {}) =>
      stream([log("stdout", "begin\n")], untilAborted(signal)),
    );
    handle.kill.mockRejectedValueOnce(new ProcessTerminalError("already exited"));

    await expect(
      run(handle).sandbox.execute({
        command: "sleep",
        signal: controller.signal,
        onStdout: () => controller.abort(),
      }),
    ).resolves.toMatchObject({ aborted: true });
  });

  it("does nothing when the signal has already aborted", async () => {
    const { sandbox } = run(fakeHandle());

    await expect(
      sandbox.execute({ command: "ls", signal: AbortSignal.abort() }),
    ).resolves.toMatchObject({ aborted: true, exitCode: null });
    expect(create).not.toHaveBeenCalled();
  });

  it("returns at once when the signal aborts during the create, and never sends the command", async () => {
    const booting = new FakeSandbox("sbx_1", "creating");
    let boot = () => {};
    booting.wait.mockImplementation(async () => {
      await new Promise<void>((resolve) => {
        boot = resolve;
      });
      booting.become("started");
      return asSandbox(booting);
    });
    const sandbox = created(booting);
    const controller = new AbortController();
    const running = sandbox.execute({ command: "ls", signal: controller.signal });
    await vi.waitFor(() => expect(booting.wait).toHaveBeenCalled());
    controller.abort();

    await expect(running).resolves.toMatchObject({ aborted: true });

    boot();
    await sandbox.execute({ command: "pwd" });
    expect(booting.process.start.mock.calls.map(([command]) => command)).toEqual(["pwd"]);
    expect(create).toHaveBeenCalledOnce();
  });

  it("stops a command whose start was still on its way when the signal aborted", async () => {
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(({ signal } = {}) => stream([], untilAborted(signal)));
    const { fake, sandbox } = run(handle);
    const abortDuringStart = async () => {
      const controller = new AbortController();
      const sent = new Promise<(handle: ProcessHandle) => void>((onSent) => {
        fake.process.start.mockImplementationOnce(() => new Promise((answer) => onSent(answer)));
      });
      const running = sandbox.execute({ command: "ls", signal: controller.signal });
      const answer = await sent;
      controller.abort();
      setTimeout(() => answer(asHandle(handle)), 5);
      return await running;
    };

    await expect(abortDuringStart()).resolves.toMatchObject({ aborted: true, exitCode: null });
    expect(handle.kill).toHaveBeenCalledOnce();

    handle.kill.mockRejectedValueOnce(new ConnectionError("network down"));
    await expect(abortDuringStart()).rejects.toThrow("network down");
  });

  it("never sends a command after the signal has aborted", async () => {
    for (let ticks = 0; ticks < 20; ticks++) {
      const handle = fakeHandle();
      handle.streamLogs.mockImplementation(({ signal } = {}) => stream([], untilAborted(signal)));
      const { fake, sandbox } = run(handle);
      const controller = new AbortController();
      const { signal } = controller;
      const abortedWhenSent: boolean[] = [];
      fake.process.start.mockImplementation(async () => {
        abortedWhenSent.push(signal.aborted);
        return asHandle(handle);
      });
      const running = sandbox.execute({ command: "ls", signal });
      for (let tick = 0; tick < ticks; tick++) {
        await Promise.resolve();
      }
      controller.abort();

      await expect(running).resolves.toMatchObject({ aborted: true });
      expect(abortedWhenSent).not.toContain(true);
    }
  });

  it("writes stdin and closes it", async () => {
    const handle = fakeHandle();
    const { fake, sandbox } = run(handle);
    await sandbox.execute({ command: "cat", stdin: "hello" });
    await sandbox.execute({ command: "cat", stdin: "" });

    expect(fake.process.start.mock.calls[0][1]).toMatchObject({ stdin: "open" });
    expect(handle.writeStdin).toHaveBeenCalledExactlyOnceWith("hello");
    expect(handle.closeStdin).toHaveBeenCalledTimes(2);
  });

  it("ignores stdin that the command did not wait for", async () => {
    const handle = fakeHandle([exited(1)]);
    handle.writeStdin.mockRejectedValue(new ProcessTerminalError("already exited"));

    await expect(
      run(handle).sandbox.execute({ command: "false", stdin: "x" }),
    ).resolves.toMatchObject({ exitCode: 1 });
  });

  it("returns the result of a command that ends while stdin is on its way", async () => {
    const handle = fakeHandle([log("stdout", "a"), ended({ reason: "timed_out", signal: "KILL" })]);
    handle.writeStdin.mockReturnValue(new Promise(() => undefined));

    await expect(
      run(handle).sandbox.execute({ command: "cat", stdin: "x" }),
    ).resolves.toMatchObject({ stdout: "a", timedOut: true });
  });

  it("stops the command when stdin cannot be sent", async () => {
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(({ signal } = {}) => stream([], untilAborted(signal)));
    handle.writeStdin.mockRejectedValue(new ConnectionError("network down"));

    await expect(run(handle).sandbox.execute({ command: "cat", stdin: "x" })).rejects.toThrow(
      "network down",
    );
    expect(handle.kill).toHaveBeenCalledOnce();
    expect(handle.streamLogs.mock.calls[0][0]?.signal?.aborted).toBe(true);
  });

  it("cuts the output at maxOutputBytes and flags output that Daytona dropped", async () => {
    const cut = run(fakeHandle([log("stdout", "ééé"), log("stdout", "a"), exited()]));
    await expect(
      cut.sandbox.execute({ command: "ls", maxOutputBytes: 3.5 }),
    ).resolves.toMatchObject({
      stdout: "é",
      stdoutTruncated: true,
      stderrTruncated: false,
    });

    const warning: StreamLogEvent = {
      type: "warning",
      cursor: "c",
      message: "frames were evicted",
      firstAvailableCursor: "d",
    };
    const dropped = run(fakeHandle([log("stdout", "a"), warning, log("stdout", "z"), exited()]));
    await expect(dropped.sandbox.execute({ command: "seq" })).resolves.toMatchObject({
      stdout: "az",
      stdoutTruncated: true,
      stderrTruncated: true,
    });
  });

  it("reads on after the last event every time the connection drops", async () => {
    const handle = fakeHandle();
    for (const n of [1, 2, 3, 4, 5]) {
      handle.streamLogs.mockImplementationOnce(() =>
        stream([log("stdout", `${n}`, `c${n}`)], Promise.reject(new ConnectionError("dropped"))),
      );
    }

    await expect(run(handle).sandbox.execute({ command: "build" })).resolves.toMatchObject({
      stdout: "12345",
      exitCode: 0,
      stdoutTruncated: false,
    });
    expect(handle.streamLogs.mock.calls.map(([options]) => options?.cursor)).toEqual([
      undefined,
      "c1",
      "c2",
      "c3",
      "c4",
      "c5",
    ]);
  });

  it("gets the result over a new connection when the old one dies silently", async () => {
    vi.useFakeTimers();
    const handle = fakeHandle();
    handle.streamLogs
      .mockImplementationOnce(({ signal } = {}) =>
        stream([log("stdout", "1", "c1")], untilAborted(signal)),
      )
      .mockImplementationOnce(() =>
        stream([log("stdout", "2", "c2"), ended({ reason: "timed_out", signal: "KILL" })]),
      );
    const running = run(handle).sandbox.execute({ command: "build", timeoutMs: 5000 });
    await vi.advanceTimersByTimeAsync(14_999);
    expect(handle.streamLogs).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);

    await expect(running).resolves.toMatchObject({
      stdout: "12",
      signal: "SIGKILL",
      timedOut: true,
      aborted: false,
      stdoutTruncated: false,
    });
  });

  it("reports a timeout with the output so far when the end is never reported", async () => {
    vi.useFakeTimers();
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(({ signal } = {}) =>
      stream([log("stdout", ".")], untilAborted(signal)),
    );
    const running = run(handle).sandbox.execute({ command: "build", timeoutMs: 5000 });
    await vi.advanceTimersByTimeAsync(45_000);

    await expect(running).resolves.toMatchObject({
      stdout: "....",
      exitCode: null,
      timedOut: true,
      stdoutTruncated: true,
    });
  });

  it("does not limit a command without a timeout", async () => {
    vi.useFakeTimers();
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(({ signal } = {}) => stream([], untilAborted(signal)));
    const controller = new AbortController();
    const { signal } = controller;
    const running = run(handle).sandbox.execute({ command: "serve", timeoutMs: 0, signal });
    await vi.advanceTimersByTimeAsync(100 * 24 * 60 * 60 * 1000);
    expect(handle.streamLogs).toHaveBeenCalledOnce();

    controller.abort();
    await expect(running).resolves.toMatchObject({ aborted: true });
  });

  it("gives up after three failed reconnects and stops the command", async () => {
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(() =>
      stream([], Promise.reject(new ConnectionError("network down"))),
    );

    await expect(run(handle).sandbox.execute({ command: "build" })).rejects.toThrow("network down");
    expect(handle.streamLogs).toHaveBeenCalledTimes(4);
    expect(handle.kill).toHaveBeenCalledOnce();
  });

  it("asks for the result when the log ends without one", async () => {
    const handle = fakeHandle([log("stdout", "a")]);
    handle.wait.mockResolvedValue({ reason: "exited", exitCode: 7 });
    const controller = new AbortController();
    const { signal } = controller;

    await expect(run(handle).sandbox.execute({ command: "ls", signal })).resolves.toMatchObject({
      stdout: "a",
      exitCode: 7,
    });
    controller.abort();
    expect(handle.wait.mock.calls[0][0]?.signal?.aborted).toBe(true);
  });

  it.each([
    new ClientTimeoutError("no answer in time"),
    new InternalServerError("bad gateway", { statusCode: 502 }),
    new ServiceUnavailableError("try again"),
    new RateLimitError("slow down"),
  ])("asks for the log again after a $name", async (error) => {
    const handle = fakeHandle([log("stdout", "a"), exited()]);
    handle.streamLogs.mockImplementationOnce(() => stream([], Promise.reject(error)));

    await expect(run(handle).sandbox.execute({ command: "ls" })).resolves.toMatchObject({
      stdout: "a",
      exitCode: 0,
    });
    expect(handle.kill).not.toHaveBeenCalled();
  });

  it("does not ask for the log again after an error that will not pass", async () => {
    const handle = fakeHandle();
    handle.streamLogs.mockImplementation(() =>
      stream([], Promise.reject(new NotFoundError("process not found"))),
    );

    await expect(run(handle).sandbox.execute({ command: "ls" })).rejects.toThrow(
      "process not found",
    );
    expect(handle.streamLogs).toHaveBeenCalledOnce();
  });

  it("requires a command and passes on a refused one", async () => {
    const { fake, sandbox } = run(fakeHandle());
    await expect(sandbox.execute({ command: "  " })).rejects.toThrow("Sandbox command is required");

    fake.process.start.mockRejectedValue(new ProcessStartFailedError("cwd does not exist"));
    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow("cwd does not exist");
    expect(fake.process.start).toHaveBeenCalledOnce();
  });
});

describe("a sandbox that stopped", () => {
  /** The first command finds the sandbox as `state`, although the handle still reads `started`. */
  const stopped = async (state: SandboxState, options?: DaytonaSandboxOptions) => {
    const fake = new FakeSandbox();
    const sandbox = created(fake, options);
    await sandbox.execute({ command: "first" });
    fake.process.start.mockRejectedValueOnce(notRunning());
    fake.refreshData.mockImplementationOnce(async () => {
      fake.become(state);
    });
    return { fake, sandbox };
  };

  it("is started, and the refused command is sent once more", async () => {
    const { fake, sandbox } = await stopped("stopped", { createTimeoutSeconds: 60 });

    await expect(sandbox.execute({ command: "second" })).resolves.toMatchObject({ exitCode: 0 });
    expect(fake.start).toHaveBeenCalledExactlyOnceWith({
      queueTimeoutSeconds: 60,
      timeoutSeconds: 70,
    });
    expect(fake.process.start.mock.calls.map(([command]) => command)).toEqual([
      "first",
      "second",
      "second",
    ]);
    expect(create).toHaveBeenCalledOnce();
  });

  it("is resumed when it was paused", async () => {
    const { fake, sandbox } = await stopped("paused");
    await sandbox.execute({ command: "second" });

    expect(fake.resume).toHaveBeenCalledOnce();
    expect(fake.start).not.toHaveBeenCalled();
  });

  it("is started once for commands that arrive together", async () => {
    const { fake, sandbox } = await stopped("stopped");
    fake.process.start.mockRejectedValueOnce(notRunning());
    await Promise.all([sandbox.execute({ command: "a" }), sandbox.execute({ command: "b" })]);

    expect(fake.start).toHaveBeenCalledOnce();
  });

  it("is waited for when its start is already pending", async () => {
    const { fake, sandbox } = await stopped("stopped");
    fake.startPending = true;
    fake.process.start.mockReset();
    fake.process.start.mockRejectedValueOnce(new SandboxWakingError("waking"));
    fake.process.start.mockResolvedValue(asHandle(fakeHandle()));

    await expect(sandbox.execute({ command: "second" })).resolves.toMatchObject({ exitCode: 0 });
    expect(fake.start).not.toHaveBeenCalled();
    expect(fake.wait).toHaveBeenCalledExactlyOnceWith({ until: "started", timeoutSeconds: 130 });
  });

  it("is waited for when another client started it first", async () => {
    const { fake, sandbox } = await stopped("stopped");
    fake.start.mockRejectedValueOnce(new ConflictError("sandbox start already in progress"));

    await expect(sandbox.execute({ command: "second" })).resolves.toMatchObject({ exitCode: 0 });
    expect(fake.start).toHaveBeenCalledOnce();
    expect(fake.wait).toHaveBeenCalledExactlyOnceWith({ until: "started", timeoutSeconds: 130 });
  });

  it("is started in the time that is left after it has finished stopping", async () => {
    vi.useFakeTimers();
    const { fake, sandbox } = await stopped("stopping");
    fake.wait.mockImplementationOnce(async () => {
      vi.setSystemTime(Date.now() + 50_000);
      fake.become("stopped");
      return asSandbox(fake);
    });
    await sandbox.execute({ command: "second" });

    expect(fake.wait).toHaveBeenCalledExactlyOnceWith({
      until: ["started", "stopped", "paused"],
      timeoutSeconds: 130,
    });
    expect(fake.start).toHaveBeenCalledExactlyOnceWith({
      queueTimeoutSeconds: 70,
      timeoutSeconds: 80,
    });
  });

  it("is kept when there is no capacity to start it, and the command is not sent", async () => {
    const { fake, sandbox } = await stopped("stopped");
    fake.start.mockRejectedValueOnce(
      new QueueTimeoutError("sbx_1", "stopped", { operation: "start" }),
    );

    await expect(sandbox.execute({ command: "second" })).rejects.toBeInstanceOf(QueueTimeoutError);
    expect(fake.start).toHaveBeenCalledOnce();
    expect(fake.process.start).toHaveBeenCalledTimes(2);
    expect(deleteById).not.toHaveBeenCalled();

    await expect(sandbox.execute({ command: "third" })).resolves.toMatchObject({ exitCode: 0 });
    expect(create).toHaveBeenCalledOnce();
  });

  it("is replaced for the next command when it no longer exists", async () => {
    const fake = new FakeSandbox();
    const sandbox = created(fake);
    await sandbox.execute({ command: "first" });
    fake.process.start.mockRejectedValueOnce(new NotFoundError("unknown sandbox"));
    fake.start.mockRejectedValueOnce(new ConflictError("sandbox is deleted, not startable"));
    fake.wait.mockRejectedValueOnce(new SandboxTerminalStateError("sbx_1", "destroyed"));
    create.mockResolvedValue(asSandbox(new FakeSandbox("sbx_2")));

    await expect(sandbox.execute({ command: "second" })).rejects.toThrow("destroyed");
    await expect(sandbox.execute({ command: "third" })).resolves.toMatchObject({ exitCode: 0 });
    expect((await sandbox.getSandbox()).id).toBe("sbx_2");
  });

  it("is deleted when it failed for good, so that its name is free for a new one", async () => {
    const { fake, sandbox } = await stopped("error", { createParams: { name: "tenant-1" } });
    fake.start.mockRejectedValueOnce(new ConflictError("sandbox is failed, not startable"));
    fake.wait.mockRejectedValueOnce(new SandboxTerminalStateError("sbx_1", "error"));

    await expect(sandbox.execute({ command: "second" })).rejects.toThrow("sbx_1");
    expect(deleteById).toHaveBeenCalledExactlyOnceWith("sbx_1");
    await sandbox.execute({ command: "third" });
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("does not get a command that was aborted while it started", async () => {
    const { fake, sandbox } = await stopped("stopped");
    const controller = new AbortController();
    fake.start.mockImplementationOnce(async () => {
      controller.abort();
      fake.become("started");
    });

    await expect(
      sandbox.execute({ command: "second", signal: controller.signal }),
    ).resolves.toMatchObject({ aborted: true });
    await sandbox.execute({ command: "third" });
    expect(fake.process.start.mock.calls.map(([command]) => command)).toEqual([
      "first",
      "second",
      "third",
    ]);
  });

  it("is replaced by getSandbox() when Daytona no longer knows it", async () => {
    const fake = new FakeSandbox();
    const sandbox = created(fake);
    await sandbox.execute({ command: "first" });
    fake.refreshData.mockRejectedValueOnce(new NotFoundError("not found"));
    create.mockResolvedValue(asSandbox(new FakeSandbox("sbx_2")));

    await expect(sandbox.getSandbox()).rejects.toThrow("not found");
    expect((await sandbox.getSandbox()).id).toBe("sbx_2");
  });

  it("does not take its replacement with it when it is deleted twice", async () => {
    const gone = new FakeSandbox();
    const sandbox = created(gone);
    await sandbox.execute({ command: "first" });
    gone.refreshData.mockRejectedValue(new NotFoundError("not found"));
    const deletes: (() => void)[] = [];
    deleteById.mockImplementation(() => new Promise((resolve) => deletes.push(resolve)));
    const first = expect(sandbox.getSandbox()).rejects.toThrow("not found");
    const second = expect(sandbox.getSandbox()).rejects.toThrow("not found");
    await vi.waitFor(() => expect(deletes).toHaveLength(2));
    create.mockResolvedValue(asSandbox(new FakeSandbox("sbx_2")));

    deletes[0]();
    await first;
    expect((await sandbox.getSandbox()).id).toBe("sbx_2");
    deletes[1]();
    await second;
    expect((await sandbox.getSandbox()).id).toBe("sbx_2");
    expect(create).toHaveBeenCalledTimes(2);

    deleteById.mockResolvedValue(undefined);
    await sandbox.destroy();
    expect(deleteById).toHaveBeenLastCalledWith("sbx_2");
  });

  it("is started before getSandbox() returns it", async () => {
    const fake = new FakeSandbox();
    const sandbox = created(fake);
    await sandbox.execute({ command: "first" });
    fake.refreshData.mockImplementationOnce(async () => {
      fake.become("stopped");
    });

    expect((await sandbox.getSandbox()).state).toBe("started");
    expect(fake.start).toHaveBeenCalledOnce();
  });
});

describe("stop and destroy", () => {
  it("stops the sandbox, and the next command starts it", async () => {
    const fake = new FakeSandbox();
    const sandbox = created(fake);
    await sandbox.stop();
    expect(fake.stop).not.toHaveBeenCalled();

    await sandbox.execute({ command: "ls" });
    await sandbox.stop();
    expect(fake.stop).toHaveBeenCalledOnce();

    await sandbox.execute({ command: "ls" });
    expect(fake.start).toHaveBeenCalledOnce();
  });

  it("deletes the sandbox and refuses further commands", async () => {
    const sandbox = created(new FakeSandbox());
    await sandbox.execute({ command: "ls" });
    await sandbox.destroy();
    await sandbox.destroy();

    expect(deleteById).toHaveBeenCalledExactlyOnceWith("sbx_1");
    expect(close).toHaveBeenCalled();
    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow("Sandbox has been destroyed");
    await expect(sandbox.getSandbox()).rejects.toThrow("Sandbox has been destroyed");
    expect(create).toHaveBeenCalledOnce();
  });

  it("reports a failed delete, and can be called again", async () => {
    deleteById.mockRejectedValueOnce(new ConnectionError("network down"));
    const sandbox = created(new FakeSandbox());
    await sandbox.execute({ command: "ls" });

    await expect(sandbox.destroy()).rejects.toThrow("network down");
    await sandbox.destroy();
    expect(deleteById).toHaveBeenCalledTimes(2);
  });

  it("does not mind that the sandbox is already gone", async () => {
    deleteById.mockRejectedValueOnce(new NotFoundError("not found"));
    const sandbox = created(new FakeSandbox());
    await sandbox.execute({ command: "ls" });

    await sandbox.destroy();
    expect(close).toHaveBeenCalledOnce();
  });

  it("cancels a create that waits for capacity", async () => {
    const queued = new FakeSandbox("sbx_queued", "queued");
    queued.wait.mockImplementation(
      () =>
        new Promise((_, reject) => {
          deleteById.mockImplementation(async () =>
            reject(new SandboxTerminalStateError("sbx_queued", "destroyed")),
          );
        }),
    );
    const sandbox = created(queued);
    const running = expect(sandbox.execute({ command: "ls" })).rejects.toThrow(
      "Sandbox has been destroyed",
    );
    await vi.waitFor(() => expect(queued.wait).toHaveBeenCalled());

    await sandbox.destroy();
    await running;
    expect(deleteById).toHaveBeenCalledWith("sbx_queued");
  });

  it("ends the pause before a refused create is repeated", async () => {
    create.mockRejectedValue(new ServiceUnavailableError("no runner free"));
    vi.mocked(delay).mockImplementationOnce((_ms, _value, options) =>
      untilAborted(options?.signal),
    );
    const sandbox = new DaytonaSandbox();
    const running = expect(sandbox.execute({ command: "ls" })).rejects.toThrow(
      "Sandbox has been destroyed",
    );
    await vi.waitFor(() => expect(delay).toHaveBeenCalled());

    await sandbox.destroy();
    await running;
    expect(create).toHaveBeenCalledOnce();
  });

  it("deletes a sandbox whose create was still on its way, also with a name", async () => {
    let answer = (_: Sandbox) => {};
    create.mockImplementation(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    const sandbox = new DaytonaSandbox({ createParams: { name: "tenant-1" } });
    const running = expect(sandbox.execute({ command: "ls" })).rejects.toThrow(
      "Sandbox has been destroyed",
    );
    await vi.waitFor(() => expect(create).toHaveBeenCalled());
    const destroying = sandbox.destroy();
    const late = new FakeSandbox("sbx_late", "queued");
    answer(asSandbox(late));

    await destroying;
    await running;
    expect(deleteById).toHaveBeenCalledExactlyOnceWith("sbx_late");
    expect(late.wait).not.toHaveBeenCalled();
  });

  it("does not send a command or start a sandbox after destroy()", async () => {
    const running = new FakeSandbox("sbx_mine");
    const provider = new DaytonaSandbox({ sandbox: asSandbox(running) });
    const command = expect(provider.execute({ command: "ls" })).rejects.toThrow("destroyed");
    await provider.destroy();
    await command;
    expect(running.process.start).not.toHaveBeenCalled();

    for (const state of ["stopped", "stopping", "starting"] as const) {
      const mine = new FakeSandbox("sbx_mine", state);
      let refreshed = () => {};
      mine.refreshData.mockReturnValueOnce(
        new Promise((resolve) => {
          refreshed = resolve;
        }),
      );
      const sandbox = new DaytonaSandbox({ sandbox: asSandbox(mine) });
      const waiting = expect(sandbox.execute({ command: "ls" })).rejects.toThrow("destroyed");
      await vi.waitFor(() => expect(mine.refreshData).toHaveBeenCalled());
      await sandbox.destroy();
      await waiting;
      refreshed();
      await new Promise((resolve) => setTimeout(resolve, 5));

      expect(mine.start).not.toHaveBeenCalled();
      expect(mine.wait).not.toHaveBeenCalled();
      expect(mine.process.start).not.toHaveBeenCalled();
    }
  });

  it("ends a command that waits for a passed-in sandbox", async () => {
    const mine = new FakeSandbox("sbx_mine", "starting");
    mine.wait.mockReturnValue(new Promise(() => undefined));
    const sandbox = new DaytonaSandbox({ sandbox: asSandbox(mine) });
    const waiting = expect(sandbox.execute({ command: "ls" })).rejects.toThrow("destroyed");
    await vi.waitFor(() => expect(mine.wait).toHaveBeenCalled());

    await sandbox.destroy();
    await waiting;
  });

  it("uses a sandbox that was passed in, and never deletes or replaces it", async () => {
    const mine = new FakeSandbox("sbx_mine");
    const sandbox = new DaytonaSandbox({ sandbox: asSandbox(mine) });
    await sandbox.execute({ command: "ls" });
    mine.process.start.mockRejectedValueOnce(new NotFoundError("unknown sandbox"));
    mine.refreshData.mockRejectedValueOnce(new NotFoundError("not found"));
    await expect(sandbox.execute({ command: "ls" })).rejects.toThrow("not found");
    await sandbox.execute({ command: "ls" });
    await sandbox.destroy();

    expect(create).not.toHaveBeenCalled();
    expect(deleteById).not.toHaveBeenCalled();
  });
});
