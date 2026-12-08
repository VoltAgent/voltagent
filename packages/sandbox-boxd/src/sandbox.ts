import type { Boxd, Machine, MachineCreateParams } from "@boxd-sh/sdk";
import {
  type WorkspaceSandbox,
  type WorkspaceSandboxExecuteOptions,
  type WorkspaceSandboxResult,
  type WorkspaceSandboxStatus,
  normalizeCommandAndArgs,
} from "@voltagent/core";
import type { BoxdSandboxDestroyAction, BoxdSandboxInstance, BoxdSandboxOptions } from "./types";
import { OutputCollector, buildCommandLine, drain, normalizeEnv } from "./utils";

const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_MAX_OUTPUT_BYTES = 5 * 1024 * 1024;
const DEFAULT_READY_TIMEOUT_MS = 120_000;
const STARTING_STATUSES = new Set(["pending", "starting", "migrating"]);
// After a timeout or abort, how long to wait for the stopped command's last
// output before returning without it.
const CLOSE_GRACE_MS = 2_000;
const STOPPED = Symbol("stopped");

type BoxdModule = typeof import("@boxd-sh/sdk");

// The boxd SDK is an ES module. A dynamic import loads it from both the ESM and
// the CommonJS build of this package.
const loadSdk = (): Promise<BoxdModule> => import("@boxd-sh/sdk");

type RunParams = {
  commandLine: string;
  env: Record<string, string>;
  cwd?: string;
  stdin?: string;
  timeoutMs: number;
  maxOutputBytes: number;
  signal?: AbortSignal;
  onStdout?: (chunk: string) => void;
  onStderr?: (chunk: string) => void;
};

type RunOutcome = Omit<WorkspaceSandboxResult, "durationMs">;

/**
 * VoltAgent workspace sandbox that runs commands in a boxd machine
 * (https://boxd.sh?ref=voltagent), a full Ubuntu VM with its own disk.
 *
 * The machine is created on the first `execute()` or `getSandbox()` call, or
 * an existing one is used when `machineId` is set. `destroy()` deletes a
 * machine the sandbox created (see `onDestroy`).
 */
export class BoxdSandbox implements WorkspaceSandbox {
  name = "boxd";
  status: WorkspaceSandboxStatus = "idle";

  private readonly apiKey?: string;
  private readonly org?: string;
  private readonly region?: string;
  private readonly baseURL?: string;
  private readonly clientOptions?: BoxdSandboxOptions["clientOptions"];
  private readonly machineId?: string;
  private readonly createParams?: MachineCreateParams;
  private readonly isolated: boolean;
  private readonly readyTimeoutMs: number;
  private readonly onDestroy: BoxdSandboxDestroyAction;
  private readonly env: Record<string, string>;
  private readonly cwd?: string;
  private readonly defaultTimeoutMs: number;
  private readonly maxOutputBytes: number;

  private sdk?: BoxdModule;
  private client?: Boxd;
  private readonly ownsClient: boolean;
  private createdMachineId?: string;
  private machineRegion?: string;
  private released = false;
  private destroying?: Promise<void>;
  private machine?: Machine;
  private machinePromise?: Promise<Machine>;

  constructor(options: BoxdSandboxOptions = {}) {
    this.apiKey = options.apiKey;
    this.org = options.org ?? (process.env.BOXD_ORG || undefined);
    this.region = options.region;
    this.baseURL = options.baseURL;
    this.clientOptions = options.clientOptions;
    this.client = options.client;
    this.ownsClient = options.client === undefined;
    this.machineId = options.machineId?.trim() || undefined;
    this.createParams = options.createParams;
    this.isolated = options.isolated ?? true;
    this.readyTimeoutMs = options.readyTimeoutMs ?? DEFAULT_READY_TIMEOUT_MS;
    this.onDestroy = options.onDestroy ?? (this.machineId ? "keep" : "delete");
    this.env = normalizeEnv(options.env);
    this.cwd = options.cwd;
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxOutputBytes = options.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;
  }

  /**
   * Returns the boxd client and the machine, creating the machine first if
   * needed. Use them for boxd APIs beyond `execute()`.
   */
  async getSandbox(): Promise<BoxdSandboxInstance> {
    const machine = await this.resolveMachine();
    return { client: await this.getClient(), machine };
  }

  getInfo(): Record<string, unknown> {
    const machine = this.machine;
    return {
      provider: "boxd",
      status: this.status,
      machineId: machine?.id ?? this.createdMachineId ?? this.machineId,
      machineName: machine?.name,
      region: machine?.region ?? this.region,
      org: machine?.org?.name ?? this.org,
    };
  }

  getInstructions(): string {
    return [
      "Commands run on a boxd Linux machine (by default Ubuntu 24.04, user `boxd` with passwordless sudo, home `/home/boxd`).",
      "Files and installed packages stay on the machine between commands.",
      "Each argument is quoted on its own: run pipes, redirects and `&&` through `sh -c '...'`.",
    ].join("\n");
  }

  async execute(options: WorkspaceSandboxExecuteOptions): Promise<WorkspaceSandboxResult> {
    const startTime = Date.now();
    const normalized = normalizeCommandAndArgs(options.command ?? "", options.args);
    const command = normalized.command.trim();
    if (!command) {
      throw new Error("Sandbox command is required");
    }
    if (this.status === "destroyed") {
      throw new Error("Sandbox has been destroyed");
    }
    if (options.signal?.aborted) {
      return abortedResult(0);
    }

    // An abort while the machine is being created returns at once. The
    // machine is still created, and destroy() removes it.
    const machine = await untilAborted(this.resolveMachine(), options.signal);
    if (machine === STOPPED || options.signal?.aborted) {
      return abortedResult(Date.now() - startTime);
    }
    // destroy() may have run while the machine was being created.
    if (this.isDestroyed()) {
      throw new Error("Sandbox has been destroyed");
    }

    const params: RunParams = {
      commandLine: buildCommandLine(command, normalized.args),
      env: { ...this.env, ...normalizeEnv(options.env) },
      cwd: options.cwd ?? this.cwd,
      stdin: options.stdin,
      timeoutMs:
        options.timeoutMs === undefined ? this.defaultTimeoutMs : Math.max(0, options.timeoutMs),
      maxOutputBytes:
        options.maxOutputBytes === undefined
          ? this.maxOutputBytes
          : Math.max(0, options.maxOutputBytes),
      signal: options.signal,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    };

    let outcome: RunOutcome;
    try {
      outcome = await this.run(machine.id, params);
    } catch (error) {
      if (!(error instanceof RunError)) {
        throw error;
      }
      // A stopped machine refuses the command before it runs. Start it and
      // run the command once more. A command that already printed output
      // has run and is never repeated.
      if (error.receivedOutput || !(await this.isStopped(machine.id, error.cause))) {
        throw error.cause;
      }
      await this.startMachine(machine.id);
      outcome = await this.run(machine.id, params);
    }

    return { ...outcome, durationMs: Date.now() - startTime };
  }

  /**
   * Delete, hibernate or keep the machine (see `onDestroy`), then close the
   * client if the sandbox created it. Later `execute()` calls throw. If the
   * delete or hibernate fails, the error is thrown and `destroy()` can be
   * called again.
   */
  async destroy(): Promise<void> {
    if (this.released) {
      return;
    }
    this.status = "destroyed";
    if (!this.destroying) {
      this.destroying = this.release().finally(() => {
        this.destroying = undefined;
      });
    }
    await this.destroying;
  }

  private async release(): Promise<void> {
    const pending = this.machinePromise;
    if (pending) {
      await pending.catch(() => undefined);
    }

    const machineId = this.createdMachineId ?? this.machineId;
    if (machineId && this.onDestroy !== "keep") {
      const client = await this.getClient();
      const { NotFoundError } = await this.getSdk();
      try {
        if (this.onDestroy === "delete") {
          await client.machines.delete(machineId, this.regionOptions());
        } else {
          await client.machines.hibernate(machineId, this.regionOptions());
        }
      } catch (error) {
        if (!(error instanceof NotFoundError)) {
          throw error;
        }
      }
    }

    this.released = true;
    this.machine = undefined;
    this.machinePromise = undefined;
    if (this.ownsClient && this.client) {
      const client = this.client;
      this.client = undefined;
      await client.close();
    }
  }

  private async run(machineId: string, params: RunParams): Promise<RunOutcome> {
    const client = await this.getClient();
    const stream = client.machines.streamExec(machineId, {
      command: params.commandLine,
      env: Object.keys(params.env).length > 0 ? params.env : undefined,
      cwd: params.cwd,
      closeStdin: params.stdin === undefined,
      ...this.regionOptions(),
    });
    if (params.stdin !== undefined) {
      stream.write(params.stdin);
      stream.end();
    }

    const stdout = new OutputCollector(params.maxOutputBytes, params.onStdout);
    const stderr = new OutputCollector(params.maxOutputBytes, params.onStderr);
    const reading = Promise.all([drain(stream.stdout, stdout), drain(stream.stderr, stderr)]);

    let timedOut = false;
    let aborted = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let markStopped!: () => void;
    const stopped = new Promise<typeof STOPPED>((resolve) => {
      markStopped = () => resolve(STOPPED);
    });
    const stop = () => {
      stream.close();
      markStopped();
    };
    const onAbort = () => {
      aborted = true;
      stop();
    };
    if (params.timeoutMs > 0) {
      timeoutId = setTimeout(() => {
        timedOut = true;
        stop();
      }, params.timeoutMs);
    }
    params.signal?.addEventListener("abort", onAbort, { once: true });
    if (params.signal?.aborted) {
      onAbort();
    }

    const exit = stream.wait().then(
      (code) => ({ code }),
      (error: unknown) => ({ error }),
    );

    try {
      const first = await Promise.race([exit, stopped]);
      if (first === STOPPED) {
        // A cancelled call may never settle, for example when it was cancelled
        // before it connected. Keep what arrived and return.
        await settleWithin(Promise.all([exit, reading]), CLOSE_GRACE_MS);
      } else if ("error" in first) {
        stream.close();
        await settleWithin(reading, CLOSE_GRACE_MS);
        throw new RunError(first.error, stdout.received || stderr.received);
      } else {
        await settleWithin(reading, CLOSE_GRACE_MS);
      }
      const code = first === STOPPED || "error" in first ? null : first.code;
      return {
        stdout: stdout.toString(),
        stderr: stderr.toString(),
        exitCode: code !== null && code >= 0 ? code : null,
        timedOut,
        aborted,
        stdoutTruncated: stdout.truncated,
        stderrTruncated: stderr.truncated,
      };
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      params.signal?.removeEventListener("abort", onAbort);
    }
  }

  private resolveMachine(): Promise<Machine> {
    if (this.status === "destroyed") {
      return Promise.reject(new Error("Sandbox has been destroyed"));
    }
    if (!this.machinePromise) {
      this.machinePromise = this.provision().then(
        (machine) => {
          this.machine = machine;
          if (this.status !== "destroyed") {
            this.status = "ready";
          }
          return machine;
        },
        (error) => {
          this.machinePromise = undefined;
          if (this.status !== "destroyed") {
            this.status = "error";
          }
          throw error;
        },
      );
    }
    return this.machinePromise;
  }

  private async provision(): Promise<Machine> {
    const client = await this.getClient();
    const regionOpts = this.regionOptions();

    // Reuse a machine created by an earlier attempt that failed while waiting,
    // so a retry never creates a second machine.
    const existingId = this.machineId ?? this.createdMachineId;
    if (existingId) {
      const machine = await client.machines.get(existingId, regionOpts);
      if (machine.status === "stopped") {
        await client.machines.start(existingId, regionOpts);
        return await this.waitUntilReady(existingId);
      }
      if (STARTING_STATUSES.has(machine.status)) {
        return await this.waitUntilReady(existingId);
      }
      if (machine.status === "failed" || machine.status === "destroyed") {
        throw new Error(`boxd machine ${existingId} is ${machine.status}`);
      }
      // Running, in standby or hibernated: the next command wakes it.
      return machine;
    }

    const params = this.buildCreateParams();
    const created = await client.machines.create(params);
    this.createdMachineId = created.id;
    // Every later call goes to the region the machine was created in.
    this.machineRegion = created.region ?? params.region ?? this.region;
    return await this.waitUntilReady(created.id);
  }

  private buildCreateParams(): MachineCreateParams {
    const params = { ...(this.createParams ?? {}) } as MachineCreateParams & {
      isolated?: boolean;
    };
    if (params.org === undefined && this.org !== undefined) {
      params.org = this.org;
    }
    if (params.region === undefined && this.region !== undefined) {
      params.region = this.region;
    }
    if (!("spec" in params && params.spec) && params.isolated === undefined) {
      params.isolated = this.isolated;
    }
    return params;
  }

  private async waitUntilReady(machineId: string): Promise<Machine> {
    const client = await this.getClient();
    return await client.machines.waitUntilReady(machineId, {
      timeout: this.readyTimeoutMs,
      ...this.regionOptions(),
    });
  }

  private async startMachine(machineId: string): Promise<void> {
    const client = await this.getClient();
    await client.machines.start(machineId, this.regionOptions());
    this.machine = await this.waitUntilReady(machineId);
  }

  private async isStopped(machineId: string, error: unknown): Promise<boolean> {
    const { ConflictError } = await this.getSdk();
    if (!(error instanceof ConflictError)) {
      return false;
    }
    const client = await this.getClient();
    const machine = await client.machines.get(machineId, this.regionOptions());
    return machine.status === "stopped";
  }

  private isDestroyed(): boolean {
    return this.status === "destroyed";
  }

  private regionOptions(): { region?: string } {
    const region = this.machineRegion ?? this.region;
    return region === undefined ? {} : { region };
  }

  private async getSdk(): Promise<BoxdModule> {
    if (!this.sdk) {
      this.sdk = await loadSdk();
    }
    return this.sdk;
  }

  private async getClient(): Promise<Boxd> {
    if (this.released) {
      throw new Error("Sandbox has been destroyed");
    }
    if (this.client) {
      return this.client;
    }
    const { Boxd } = await this.getSdk();
    const options = { ...(this.clientOptions ?? {}) };
    if (this.apiKey !== undefined && options.apiKey === undefined) {
      options.apiKey = this.apiKey;
    }
    if (this.baseURL !== undefined && options.baseURL === undefined) {
      options.baseURL = this.baseURL;
    }
    if (this.region !== undefined && options.region === undefined) {
      options.region = this.region;
    }
    this.client = new Boxd(options);
    return this.client;
  }
}

/** An exec failure, with whether the command printed anything before it. */
class RunError extends Error {
  constructor(
    override readonly cause: unknown,
    readonly receivedOutput: boolean,
  ) {
    super("boxd exec failed");
  }
}

/** Resolve with `promise`, or with `STOPPED` once `signal` aborts. */
async function untilAborted<T>(
  promise: Promise<T>,
  signal: AbortSignal | undefined,
): Promise<T | typeof STOPPED> {
  if (!signal) {
    return await promise;
  }
  let onAbort!: () => void;
  const aborted = new Promise<typeof STOPPED>((resolve) => {
    onAbort = () => resolve(STOPPED);
  });
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    return await Promise.race([promise, aborted]);
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

/** Wait for `promise`, but no longer than `ms`. */
async function settleWithin(promise: Promise<unknown>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, ms);
  });
  try {
    await Promise.race([promise.then(() => undefined), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function abortedResult(durationMs: number): WorkspaceSandboxResult {
  return {
    stdout: "",
    stderr: "",
    exitCode: null,
    durationMs,
    timedOut: false,
    aborted: true,
    stdoutTruncated: false,
    stderrTruncated: false,
  };
}
