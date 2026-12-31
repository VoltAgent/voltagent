import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { Daytona, type DaytonaConfig, type DaytonaV2Client } from "@daytona/sdk";
import {
  ClientTimeoutError,
  ConflictError,
  ConnectionError,
  type CreateSandboxOptions,
  InternalServerError,
  type LifecyclePolicyOptions,
  LimitExceededError,
  NotFoundError,
  type ProcessHandle,
  type ProcessStartOptions,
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
  type WaitOptions,
  type WaitResult,
} from "@daytona/sdk/v2";
import {
  type WorkspaceSandbox,
  type WorkspaceSandboxExecuteOptions,
  type WorkspaceSandboxResult,
  normalizeCommandAndArgs,
} from "@voltagent/core";
import { OutputBuffer } from "./output";
import { escapeShellArg, normalizeEnv } from "./shell";

export type DaytonaSandboxInstance = Sandbox;

export type DaytonaSandboxCreateParams = Omit<
  CreateSandboxOptions,
  "createTimeoutSeconds" | "idempotencyKey" | "waitSeconds"
> & {
  /** Name or ID of an image pulled or built on Daytona v2. Defaults to Daytona's default image. */
  image?: string;
};

export type DaytonaSandboxOptions = {
  /** Defaults to the `DAYTONA_API_KEY` environment variable. */
  apiKey?: string;
  clientOptions?: DaytonaConfig;
  createParams?: DaytonaSandboxCreateParams;
  /** Time to create or restart the sandbox, including the wait for free capacity. */
  createTimeoutSeconds?: number;
  env?: Record<string, string>;
  cwd?: string;
  defaultTimeoutMs?: number;
  maxOutputBytes?: number;
  /** An existing Daytona v2 sandbox to use. `destroy()` does not delete it. */
  sandbox?: DaytonaSandboxInstance;
};

const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_MAX_OUTPUT_BYTES = 5 * 1024 * 1024;
const DEFAULT_CREATE_TIMEOUT_SECONDS = 120;
/** The longest lifetime that every Daytona plan accepts. */
const LIFETIME_SECONDS = 24 * 60 * 60;
const IDLE_TIMEOUT_SECONDS = 15 * 60;
/** Lets Daytona end a start or a command before the client gives up on it. */
const CLIENT_MARGIN_SECONDS = 10;
const KILL_AFTER_SECONDS = 1;
/** Output is read for this much longer after the end of a command. */
const DRAIN_MS = 1000;
const MAX_CREATE_PAUSE_MS = 10_000;
const MAX_RECONNECTS = 3;
const MAX_TIMER_MS = 2 ** 31 - 1;
const DESTROYED_MESSAGE = "Sandbox has been destroyed";
const STARTING_STATES: readonly SandboxState[] = ["queued", "creating", "starting"];
const GONE_STATES: readonly SandboxState[] = ["error", "destroying", "destroyed"];

/**
 * Daytona deletes a sandbox after 300 seconds unless its lifetime is set. By default, stop it after
 * 15 idle minutes instead, and keep its disk. Other defaults would lock users out of the sandboxes
 * they have by `name`: Daytona refuses a known name with other create options.
 */
const withLifecycleDefaults = (
  persistent: boolean,
  policy?: LifecyclePolicyOptions | null,
): LifecyclePolicyOptions => {
  const action = persistent ? "stop" : "delete";
  const idleExpirySeconds = policy?.idleExpirySeconds ?? IDLE_TIMEOUT_SECONDS;
  return {
    ...policy,
    timeoutSeconds: policy?.timeoutSeconds ?? LIFETIME_SECONDS,
    onTimeout: policy?.onTimeout ?? action,
    idleExpirySeconds,
    // Daytona refuses an action when the idle timeout is turned off with -1.
    onIdleTimeout: idleExpirySeconds > 0 ? (policy?.onIdleTimeout ?? action) : undefined,
  };
};

/** Daytona refused the command before running it, so it is safe to send it again. */
const isNotRunning = (error: unknown): boolean =>
  error instanceof SandboxNotRunningError ||
  error instanceof SandboxWakingError ||
  error instanceof NotFoundError;

/** Daytona cannot take the create right now. A `LimitExceededError` does not pass by waiting. */
const isRefusedForNow = (error: unknown): error is RateLimitError | ServiceUnavailableError =>
  error instanceof ServiceUnavailableError ||
  (error instanceof RateLimitError && !(error instanceof LimitExceededError));

/** A read that is worth repeating, by the SDK's own rule. */
const isTransient = (error: unknown): boolean =>
  error instanceof ConnectionError ||
  error instanceof ClientTimeoutError ||
  error instanceof InternalServerError ||
  isRefusedForNow(error);

const isGone = (error: unknown): boolean =>
  error instanceof NotFoundError ||
  (error instanceof SandboxTerminalStateError && GONE_STATES.includes(error.state));

/** Only the SDK's own `create()` wait reports a create that found no capacity as a queue timeout. */
const asCreateError = (error: unknown): unknown => {
  if (
    error instanceof SandboxTerminalStateError &&
    !(error instanceof QueueTimeoutError) &&
    error.reason === "queue_timed_out"
  ) {
    const { sandboxId, state, rawState, reason } = error;
    return new QueueTimeoutError(sandboxId, state, { rawState, reason, operation: "create" });
  }
  return error;
};

/** Stops a command and everything it started. Rejects if the command may still be running. */
const stopCommand = async (handle: ProcessHandle): Promise<void> => {
  try {
    await handle.kill({ signal: "TERM", escalateAfterSeconds: KILL_AFTER_SECONDS });
  } catch (error) {
    // 409 or 404: the command, or its sandbox, has already ended.
    if (!(error instanceof ConflictError || error instanceof NotFoundError)) {
      throw error;
    }
  }
};

const sendStdin = async (handle: ProcessHandle, stdin?: string): Promise<void> => {
  if (stdin === undefined) {
    return;
  }
  try {
    if (stdin.length > 0) {
      await handle.writeStdin(stdin);
    }
    await handle.closeStdin();
  } catch (error) {
    // 409: the command ended or closed its stdin without reading all of it.
    if (!(error instanceof ConflictError)) {
      throw error;
    }
  }
};

/** Resolves to `undefined` as soon as `signal` aborts. `action` goes on without the caller. */
const untilAborted = async <T>(
  action: () => Promise<T>,
  signal: AbortSignal,
): Promise<T | undefined> => {
  if (signal.aborted) {
    return undefined;
  }
  let onAbort: (() => void) | undefined;
  const aborted = new Promise<undefined>((resolve) => {
    onAbort = () => resolve(undefined);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([action(), aborted]);
  } finally {
    if (onAbort) {
      signal.removeEventListener("abort", onAbort);
    }
  }
};

/**
 * Runs workspace commands in a Daytona v2 sandbox. The sandbox is created by the first command.
 */
export class DaytonaSandbox implements WorkspaceSandbox {
  name = "daytona";
  private readonly apiKey?: string;
  private readonly clientOptions?: DaytonaConfig;
  private readonly createParams: DaytonaSandboxCreateParams;
  private readonly createTimeoutSeconds: number;
  private readonly env: Record<string, string>;
  private readonly cwd?: string;
  private readonly defaultTimeoutMs: number;
  private readonly maxOutputBytes: number;
  /** If the reply to a create is lost, the next create with this key returns the same sandbox. */
  private readonly idempotencyKey = randomUUID();
  private client?: Daytona;
  private sandboxPromise?: Promise<DaytonaSandboxInstance>;
  private restartPromise?: Promise<void>;
  /** The sandbox that this provider created and has to delete. */
  private ownedId?: string;
  /** Set when the reply to a create was lost, so that Daytona may have a sandbox without a known ID. */
  private lostCreate?: SandboxCreateConnectionError | SandboxCreateRequestTimeoutError;
  private readonly destroying = new AbortController();

  constructor(options: DaytonaSandboxOptions = {}) {
    this.apiKey = options.apiKey;
    this.clientOptions = options.clientOptions;
    this.createParams = options.createParams ?? {};
    this.createTimeoutSeconds = options.createTimeoutSeconds ?? DEFAULT_CREATE_TIMEOUT_SECONDS;
    this.env = normalizeEnv(options.env);
    this.cwd = options.cwd;
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxOutputBytes = options.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;
    this.sandboxPromise = options.sandbox && Promise.resolve(options.sandbox);
  }

  private get destroyed(): boolean {
    return this.destroying.signal.aborted;
  }

  private throwIfDestroyed(): void {
    if (this.destroyed) {
      throw new Error(DESTROYED_MESSAGE);
    }
  }

  private startDeadline(): number {
    return Date.now() + this.createTimeoutSeconds * 1000;
  }

  /** The SDK repeats a refused create only if `create()` also waits for the sandbox. */
  private async requestSandbox(
    v2: DaytonaV2Client,
    image: string | undefined,
    options: CreateSandboxOptions,
    deadline: number,
  ): Promise<DaytonaSandboxInstance> {
    let pauseMs = 1000;
    while (true) {
      try {
        const sandbox = await v2.create(image, options);
        this.lostCreate = undefined;
        return sandbox;
      } catch (error) {
        if (
          error instanceof SandboxCreateConnectionError ||
          error instanceof SandboxCreateRequestTimeoutError
        ) {
          this.lostCreate = error;
        } else if (isGone(error)) {
          // There is no sandbox, or the error has the ID of a failed one.
          this.lostCreate = undefined;
        }
        if (!isRefusedForNow(error)) {
          throw error;
        }
        const retryAfterMs = error.retryAfterMs ?? (error.retryAfterSeconds ?? 0) * 1000;
        const waitMs = Math.max(pauseMs, retryAfterMs);
        if (this.destroyed || Date.now() + waitMs >= deadline) {
          throw error;
        }
        await delay(waitMs, undefined, { signal: this.destroying.signal });
        pauseMs = Math.min(pauseMs * 2, MAX_CREATE_PAUSE_MS);
      }
    }
  }

  private async createSandbox(): Promise<DaytonaSandboxInstance> {
    const { image, persistent = true, lifecyclePolicy, ...params } = this.createParams;
    this.client ??= new Daytona({ apiKey: this.apiKey, ...this.clientOptions });
    const { v2 } = this.client;
    const deadline = this.startDeadline();
    const options: CreateSandboxOptions = {
      ...params,
      persistent,
      lifecyclePolicy: withLifecycleDefaults(persistent, lifecyclePolicy),
      createTimeoutSeconds: this.createTimeoutSeconds,
      // Wait in `startSandbox()` instead: `destroy()` can then cancel a create that still waits
      // for capacity, and a create with a known `name` can return a stopped sandbox.
      waitSeconds: 0,
      // With a `name`, the SDK derives the key from it.
      idempotencyKey: params.name ? undefined : this.idempotencyKey,
    };
    try {
      const sandbox = await this.requestSandbox(v2, image, options, deadline);
      this.ownedId = sandbox.id;
      if (sandbox.state !== "started") {
        await this.startSandbox(sandbox, deadline);
      }
      return sandbox;
    } catch (error) {
      const terminal = error instanceof SandboxTerminalStateError ? error : undefined;
      this.ownedId = terminal?.sandboxId ?? this.ownedId;
      // Left alone, a sandbox that is not up yet can still start, unused, and cost money. One with a
      // `name` is found again by the next create, so it is deleted only if it can never start.
      if (!params.name || this.destroyed || terminal?.state === "error") {
        // `destroy()` tries again if this fails.
        await this.deleteOwned().catch(() => undefined);
      }
      throw this.destroyed ? new Error(DESTROYED_MESSAGE) : asCreateError(error);
    }
  }

  /** Starts the sandbox, unless it is already on its way up, and waits until it runs. */
  private async startSandbox(
    sandbox: DaytonaSandboxInstance,
    deadline = this.startDeadline(),
  ): Promise<void> {
    const secondsLeft = () => Math.max(1, Math.ceil((deadline - Date.now()) / 1000));
    const waitFor = async (until: WaitOptions["until"]) => {
      this.throwIfDestroyed();
      await sandbox.wait({ until, timeoutSeconds: secondsLeft() + CLIENT_MARGIN_SECONDS });
    };

    await sandbox.refreshData();
    if (sandbox.state === "stopping" || sandbox.state === "pausing") {
      await waitFor(["started", "stopped", "paused"]);
    }
    // A sandbox that waits for capacity can still read `stopped`. A second start would be refused.
    if (!sandbox.startPending && !STARTING_STATES.includes(sandbox.state)) {
      const queueTimeoutSeconds = secondsLeft();
      const timeoutSeconds = queueTimeoutSeconds + CLIENT_MARGIN_SECONDS;
      const options = { queueTimeoutSeconds, timeoutSeconds };
      this.throwIfDestroyed();
      try {
        await (sandbox.state === "paused" ? sandbox.resume(options) : sandbox.start(options));
        return;
      } catch (error) {
        // 409: it is running after all, or another client started it first.
        if (!(error instanceof ConflictError) || error instanceof SandboxTerminalStateError) {
          throw error;
        }
      }
    }
    await waitFor("started");
  }

  /** Commands that find the sandbox stopped at the same time share one start. */
  private restartSandbox(sandbox: DaytonaSandboxInstance): Promise<void> {
    this.restartPromise ??= this.startSandbox(sandbox)
      .catch(async (error) => {
        await this.forgetIfGone(sandbox, error);
        throw error;
      })
      .finally(() => {
        this.restartPromise = undefined;
      });
    return this.restartPromise;
  }

  /** Lets the next command create a new sandbox if this one can never run again. */
  private async forgetIfGone(sandbox: DaytonaSandboxInstance, error: unknown): Promise<void> {
    if (!isGone(error) || sandbox.id !== this.ownedId) {
      return;
    }
    const { sandboxPromise } = this;
    // Frees its name.
    await this.deleteOwned().catch(() => undefined);
    // A call that ran at the same time can have replaced it by now.
    if (this.sandboxPromise === sandboxPromise) {
      this.sandboxPromise = undefined;
    }
  }

  private async resolveSandbox(): Promise<DaytonaSandboxInstance> {
    this.throwIfDestroyed();
    this.sandboxPromise ??= this.createSandbox().catch((error) => {
      this.sandboxPromise = undefined;
      throw error;
    });
    return await this.sandboxPromise;
  }

  /**
   * Returns the running Daytona v2 SDK sandbox.
   * Use this when you need Daytona-specific APIs beyond `execute`.
   */
  async getSandbox(): Promise<DaytonaSandboxInstance> {
    const sandbox = await this.resolveSandbox();
    try {
      await sandbox.refreshData();
    } catch (error) {
      await this.forgetIfGone(sandbox, error);
      throw error;
    }
    if (sandbox.state !== "started") {
      await this.restartSandbox(sandbox);
    }
    return sandbox;
  }

  /** Stops the sandbox and keeps its files. The next command starts it again. */
  async stop(): Promise<void> {
    const sandbox = await this.sandboxPromise?.catch(() => undefined);
    await sandbox?.stop();
  }

  private async deleteOwned(): Promise<void> {
    const id = this.ownedId;
    if (!id) {
      return;
    }
    await this.client?.v2.delete(id).catch((error) => {
      if (!(error instanceof NotFoundError)) {
        throw error;
      }
    });
    if (this.ownedId === id) {
      this.ownedId = undefined;
    }
  }

  /** Deletes the sandbox, also while it is still being created. Can be called again if it fails. */
  async destroy(): Promise<void> {
    this.destroying.abort();
    await this.deleteOwned();
    // A create that is still on its way does not start its sandbox anymore.
    await this.sandboxPromise?.catch(() => undefined);
    if (this.lostCreate) {
      // The same request returns the sandbox, if there is one.
      await this.createSandbox().catch(() => undefined);
    }
    if (this.lostCreate) {
      throw this.lostCreate;
    }
    await this.deleteOwned();
    this.sandboxPromise = undefined;
    await this.client?.close();
  }

  /** Resolves to `undefined` if `signal` aborts before the command is sent. */
  private async startCommand(
    commandLine: string,
    options: ProcessStartOptions,
    signal?: AbortSignal,
  ): Promise<ProcessHandle | undefined> {
    const { signal: destroying } = this.destroying;
    const ended = AbortSignal.any(signal ? [signal, destroying] : [destroying]);
    const sandbox = await untilAborted(() => this.resolveSandbox(), ended);
    this.throwIfDestroyed();
    if (!sandbox || signal?.aborted) {
      return undefined;
    }
    if (sandbox.state === "started") {
      try {
        return await sandbox.process.start(commandLine, options);
      } catch (error) {
        if (!isNotRunning(error)) {
          throw error;
        }
      }
    }
    await untilAborted(() => this.restartSandbox(sandbox), ended);
    this.throwIfDestroyed();
    if (signal?.aborted) {
      return undefined;
    }
    return await sandbox.process.start(commandLine, options);
  }

  /** Collects the output until the command ends. */
  private async followCommand(
    handle: ProcessHandle,
    stdout: OutputBuffer,
    stderr: OutputBuffer,
    timeoutMs: number,
    signal: AbortSignal,
  ): Promise<WaitResult> {
    const endsAt = timeoutMs > 0 ? Date.now() + timeoutMs : Number.POSITIVE_INFINITY;
    const markIncomplete = () => {
      stdout.truncated = true;
      stderr.truncated = true;
    };
    let end: WaitResult | undefined;
    let cursor: string | undefined;
    let reconnects = 0;
    while (true) {
      const stop = new AbortController();
      const stopIn = (ms: number) => setTimeout(() => stop.abort(), Math.min(ms, MAX_TIMER_MS));
      // The sandbox stops the command at its deadline. If that is not reported, the connection is dead.
      let timer =
        timeoutMs > 0
          ? stopIn(Math.max(0, endsAt - Date.now()) + CLIENT_MARGIN_SECONDS * 1000)
          : undefined;
      const options = { cursor, signal: AbortSignal.any([signal, stop.signal]) };
      try {
        for await (const event of handle.streamLogs(options)) {
          cursor = event.cursor;
          if (Date.now() < endsAt) {
            reconnects = 0;
          }
          if (event.type === "state") {
            // The last output can still follow. Do not wait for the end of the log: it goes on for as
            // long as a background process that the command left behind writes to it.
            end = event.result;
            clearTimeout(timer);
            timer = stopIn(DRAIN_MS);
          } else if (event.type === "warning") {
            // Output that was written faster than it could be read is lost.
            markIncomplete();
          } else if (event.type === "log" && event.frame.channel === "stdout") {
            stdout.append(event.frame.data);
          } else if (event.type === "log" && event.frame.channel === "stderr") {
            stderr.append(event.frame.data);
          }
        }
        break;
      } catch (error) {
        if (end) {
          if (!stop.signal.aborted) {
            markIncomplete();
          }
          return end;
        }
        if (signal.aborted || !(isTransient(error) || stop.signal.aborted)) {
          throw error;
        }
        if (reconnects === MAX_RECONNECTS) {
          if (Date.now() < endsAt) {
            throw error;
          }
          markIncomplete();
          return { reason: "timed_out" };
        }
        // The command goes on without the connection: read on after the last event.
        reconnects += 1;
        await delay(reconnects * 1000, undefined, { signal });
      } finally {
        clearTimeout(timer);
      }
    }
    return end ?? (await handle.wait({ signal }));
  }

  async execute(options: WorkspaceSandboxExecuteOptions): Promise<WorkspaceSandboxResult> {
    const startTime = Date.now();
    const { command, args } = normalizeCommandAndArgs(options.command ?? "", options.args);

    if (!command) {
      throw new Error("Sandbox command is required");
    }

    const { signal, stdin } = options;
    const timeoutMs = Math.max(0, options.timeoutMs ?? this.defaultTimeoutMs);
    const maxOutputBytes = Math.max(0, options.maxOutputBytes ?? this.maxOutputBytes);
    const stdout = new OutputBuffer(maxOutputBytes, options.onStdout);
    const stderr = new OutputBuffer(maxOutputBytes, options.onStderr);

    const buildResult = (end?: WaitResult): WorkspaceSandboxResult => ({
      stdout: stdout.toString(),
      stderr: stderr.toString(),
      exitCode: end?.exitCode ?? null,
      signal: end?.signal ? `SIG${end.signal}` : undefined,
      durationMs: Date.now() - startTime,
      timedOut: end?.reason === "timed_out",
      aborted: end === undefined,
      stdoutTruncated: stdout.truncated,
      stderrTruncated: stderr.truncated,
    });

    const handle = await this.startCommand(
      [command, ...(args ?? [])].map(escapeShellArg).join(" "),
      {
        cwd: options.cwd ?? this.cwd,
        env: { ...this.env, ...normalizeEnv(options.env) },
        // Enforced in the sandbox, so a command cannot outlive it even if this process ends.
        executionTimeoutSeconds: timeoutMs / 1000,
        stdin: stdin === undefined ? "closed" : "open",
      },
      signal,
    );
    if (!handle) {
      return buildResult();
    }

    const reading = new AbortController();
    const ended = AbortSignal.any(signal ? [signal, reading.signal] : [reading.signal]);
    try {
      const following = this.followCommand(handle, stdout, stderr, timeoutMs, ended);
      // Only a failure counts here: stdin that is still on its way does not hold back the result.
      const sending = sendStdin(handle, stdin).then(() => following);
      return buildResult(await Promise.race([following, sending]));
    } catch (error) {
      reading.abort();
      if (signal?.aborted) {
        await stopCommand(handle);
        return buildResult();
      }
      await stopCommand(handle).catch(() => undefined);
      throw error;
    }
  }
}
