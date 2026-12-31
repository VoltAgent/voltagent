import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { Daytona, type DaytonaConfig } from "@daytona/sdk";
import {
  ConflictError,
  ConnectionError,
  type CreateSandboxOptions,
  type LifecyclePolicyOptions,
  NotFoundError,
  type ProcessHandle,
  type ProcessStartOptions,
  QueueTimeoutError,
  type Sandbox,
  SandboxNotRunningError,
  type SandboxState,
  SandboxTerminalStateError,
  SandboxWakingError,
  type WaitResult,
} from "@daytona/sdk/v2";
import {
  type WorkspaceSandbox,
  type WorkspaceSandboxExecuteOptions,
  type WorkspaceSandboxResult,
  normalizeCommandAndArgs,
} from "@voltagent/core";
import { OutputBuffer } from "./output";
import { buildCommandLine, normalizeEnv } from "./shell";

export type DaytonaSandboxInstance = Sandbox;

export type DaytonaSandboxCreateParams = Omit<
  CreateSandboxOptions,
  "createTimeoutSeconds" | "idempotencyKey" | "waitSeconds"
> & {
  /** Name or ID of a Daytona image. Defaults to Daytona's default image. */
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
/** Lets Daytona give up on a start before the client does. */
const START_WAIT_MARGIN_SECONDS = 10;
const KILL_AFTER_SECONDS = 1;
const MAX_RECONNECTS = 3;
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

/** Stops a command and everything it started. */
const stopCommand = async (handle: ProcessHandle): Promise<void> => {
  await handle
    .kill({ signal: "TERM", escalateAfterSeconds: KILL_AFTER_SECONDS })
    .catch(() => undefined);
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

/** Resolves to `undefined` as soon as `signal` aborts. `promise` goes on without the caller. */
const untilAborted = async <T>(
  promise: Promise<T>,
  signal?: AbortSignal,
): Promise<T | undefined> => {
  if (!signal) {
    return await promise;
  }
  let onAbort: (() => void) | undefined;
  const aborted = new Promise<undefined>((resolve) => {
    onAbort = () => resolve(undefined);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([promise, aborted]);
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
  private readonly providedSandbox?: DaytonaSandboxInstance;
  /** If the reply to a create is lost, the next create with this key returns the same sandbox. */
  private readonly idempotencyKey = randomUUID();
  private client?: Daytona;
  private sandbox?: DaytonaSandboxInstance;
  private sandboxPromise?: Promise<DaytonaSandboxInstance>;
  private restartPromise?: Promise<void>;
  private destroyed = false;

  constructor(options: DaytonaSandboxOptions = {}) {
    this.apiKey = options.apiKey;
    this.clientOptions = options.clientOptions;
    this.createParams = options.createParams ?? {};
    this.createTimeoutSeconds = options.createTimeoutSeconds ?? DEFAULT_CREATE_TIMEOUT_SECONDS;
    this.env = normalizeEnv(options.env);
    this.cwd = options.cwd;
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxOutputBytes = options.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;
    this.providedSandbox = options.sandbox;
    this.sandbox = options.sandbox;
    this.sandboxPromise = options.sandbox && Promise.resolve(options.sandbox);
  }

  private async createSandbox(): Promise<DaytonaSandboxInstance> {
    const { image, persistent = true, lifecyclePolicy, ...params } = this.createParams;
    this.client ??= new Daytona({ apiKey: this.apiKey, ...this.clientOptions });
    const { v2 } = this.client;
    let sandbox: DaytonaSandboxInstance | undefined;
    try {
      sandbox = await v2.create(image, {
        ...params,
        persistent,
        lifecyclePolicy: withLifecycleDefaults(persistent, lifecyclePolicy),
        createTimeoutSeconds: this.createTimeoutSeconds,
        // Wait in `startSandbox()` instead: `destroy()` can then cancel a create that still waits
        // for capacity, and a create with a known `name` can return a stopped sandbox.
        waitSeconds: 0,
        // With a `name`, Daytona derives the key from it.
        idempotencyKey: params.name ? undefined : this.idempotencyKey,
      });
      this.sandbox = sandbox;
      if (this.destroyed) {
        throw new Error("Sandbox has been destroyed");
      }
      if (sandbox.state !== "started") {
        await this.startSandbox(sandbox);
      }
      return sandbox;
    } catch (error) {
      this.sandbox = undefined;
      const terminal = error instanceof SandboxTerminalStateError ? error : undefined;
      const id = sandbox?.id ?? terminal?.sandboxId;
      // Left alone, a sandbox that is not up yet can still start, unused, and cost money. One with a
      // `name` is found again by the next create, so it is deleted only if it can never start.
      if (id && (!params.name || this.destroyed || terminal?.state === "error")) {
        await v2.delete(id).catch(() => undefined);
      }
      throw asCreateError(error);
    }
  }

  /** Starts the sandbox, unless it is already on its way up, and waits until it runs. */
  private async startSandbox(sandbox: DaytonaSandboxInstance): Promise<void> {
    const queueTimeoutSeconds = this.createTimeoutSeconds;
    const timeoutSeconds = queueTimeoutSeconds + START_WAIT_MARGIN_SECONDS;

    await sandbox.refreshData();
    if (sandbox.state === "stopping" || sandbox.state === "pausing") {
      await sandbox.wait({ until: ["started", "stopped", "paused"], timeoutSeconds });
    }
    // A sandbox that waits for capacity can still read `stopped`. A second start would be refused.
    if (!sandbox.startPending && !STARTING_STATES.includes(sandbox.state)) {
      const options = { queueTimeoutSeconds, timeoutSeconds };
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
    await sandbox.wait({ until: "started", timeoutSeconds });
  }

  /** Commands that find the sandbox stopped at the same time share one start. */
  private restartSandbox(sandbox: DaytonaSandboxInstance): Promise<void> {
    this.restartPromise ??= this.startSandbox(sandbox)
      .catch(async (error) => {
        if (isGone(error) && sandbox !== this.providedSandbox) {
          // Frees its name, so that the next command gets a new sandbox.
          await sandbox.delete().catch(() => undefined);
          if (this.sandbox === sandbox) {
            this.sandbox = undefined;
            this.sandboxPromise = undefined;
          }
        }
        throw error;
      })
      .finally(() => {
        this.restartPromise = undefined;
      });
    return this.restartPromise;
  }

  private async resolveSandbox(): Promise<DaytonaSandboxInstance> {
    if (this.destroyed) {
      throw new Error("Sandbox has been destroyed");
    }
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
    await sandbox.refreshData();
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

  /** Deletes the sandbox, also while it is still being created. */
  async destroy(): Promise<void> {
    this.destroyed = true;
    if (this.sandbox && this.sandbox !== this.providedSandbox) {
      await this.sandbox.delete();
    }
    // `createSandbox()` deletes a sandbox whose create request was still on its way.
    await this.sandboxPromise?.catch(() => undefined);
    this.sandbox = undefined;
    this.sandboxPromise = undefined;
    await this.client?.close();
  }

  private async startCommand(
    commandLine: string,
    options: ProcessStartOptions,
    signal?: AbortSignal,
  ): Promise<ProcessHandle | undefined> {
    const sandbox = await this.resolveSandbox();
    if (signal?.aborted) {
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
    await this.restartSandbox(sandbox);
    if (signal?.aborted) {
      return undefined;
    }
    return await sandbox.process.start(commandLine, options);
  }

  /**
   * Collects the output until the command ends. The log goes on for as long as a background process
   * that the command left behind writes to it, so do not wait for the end of the log.
   */
  private async followCommand(
    handle: ProcessHandle,
    stdout: OutputBuffer,
    stderr: OutputBuffer,
    signal?: AbortSignal,
  ): Promise<WaitResult> {
    let cursor: string | undefined;
    let reconnects = 0;
    while (true) {
      try {
        for await (const event of handle.streamLogs({ cursor, signal })) {
          cursor = event.cursor;
          reconnects = 0;
          if (event.type === "state") {
            return event.result;
          }
          if (event.type === "warning") {
            // Output that was written faster than it could be read is lost.
            stdout.truncated = true;
            stderr.truncated = true;
          } else if (event.type === "log" && event.frame.channel === "stdout") {
            stdout.append(event.frame.data);
          } else if (event.type === "log" && event.frame.channel === "stderr") {
            stderr.append(event.frame.data);
          }
        }
        return await handle.wait({ signal });
      } catch (error) {
        // The command goes on without the connection: read on after the last event.
        if (
          signal?.aborted ||
          !(error instanceof ConnectionError) ||
          reconnects === MAX_RECONNECTS
        ) {
          throw error;
        }
        reconnects += 1;
        await delay(reconnects * 1000, undefined, { signal });
      }
    }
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

    if (signal?.aborted) {
      return buildResult();
    }

    const starting = this.startCommand(
      buildCommandLine(command, args),
      {
        cwd: options.cwd ?? this.cwd,
        env: { ...this.env, ...normalizeEnv(options.env) },
        // Enforced in the sandbox, so a command cannot outlive it even if this process ends.
        executionTimeoutSeconds: timeoutMs / 1000,
        stdin: stdin === undefined ? "closed" : "open",
      },
      signal,
    );
    const handle = await untilAborted(starting, signal);
    if (!handle) {
      starting.then((late) => late && stopCommand(late)).catch(() => undefined);
      return buildResult();
    }

    try {
      const [end] = await Promise.all([
        this.followCommand(handle, stdout, stderr, signal),
        sendStdin(handle, stdin),
      ]);
      return buildResult(end);
    } catch (error) {
      await stopCommand(handle);
      if (signal?.aborted) {
        return buildResult();
      }
      throw error;
    }
  }
}
