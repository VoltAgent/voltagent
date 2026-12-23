import {
  type WorkspaceSandbox,
  type WorkspaceSandboxExecuteOptions,
  type WorkspaceSandboxResult,
  type WorkspaceSandboxStatus,
  normalizeCommandAndArgs,
} from "@voltagent/core";
import {
  GmiClient,
  type GmiDataPlane,
  type GmiExecution,
  type GmiSandboxView,
  isStatus,
  isTransientError,
} from "./client";
import {
  CANCEL_WAIT_MS,
  DEFAULT_BASE_URL,
  DEFAULT_MAX_OUTPUT_BYTES,
  DEFAULT_READY_TIMEOUT_MS,
  DEFAULT_TIMEOUT_MS,
  EXECUTION_GRACE_MS,
  MAX_EXECUTION_TIMEOUT_SECONDS,
  MAX_WAIT_TIMEOUT_SECONDS,
  MIN_EXECUTION_TIMEOUT_SECONDS,
  POLL_INITIAL_DELAY_MS,
  POLL_MAX_DELAY_MS,
  REQUEST_TIMEOUT_MS,
} from "./constants";
import type { GmiSandboxInstance, GmiSandboxOptions } from "./types";
import { buildCommandLine, nextDelay, normalizeEnv, sleep, truncateOutput } from "./utils";

type Envelope<T> = { data: T };

type ConnectedSandbox = {
  id: string;
  view: GmiSandboxView;
  plane: GmiDataPlane;
  /**
   * Whether this instance created the sandbox (and so deletes it on destroy).
   */
  owned: boolean;
};

type ExecParameters = {
  command: string;
  envs?: Record<string, string>;
  cwd?: string;
  user?: string;
  execution_timeout_seconds: number;
};

type StopReason = "aborted" | "timedOut";

type ExecutionOutcome = {
  execution?: GmiExecution;
  stopped?: StopReason;
};

/**
 * Execution states that never change again.
 */
const TERMINAL_EXECUTION_STATES = new Set([
  "succeeded",
  "failed",
  "error",
  "canceled",
  "cancelled",
  "timed_out",
]);

/**
 * Sandbox states that never lead to `running` on their own. `paused` while waiting
 * means a resume failed.
 */
const FATAL_SANDBOX_STATES = new Set(["failed", "deleting", "deleted", "paused"]);

/**
 * VoltAgent workspace sandbox provider backed by GMI Cloud sandboxes, driven through the
 * GMI Sandbox REST API (https://docs.gmicloud.ai/agentbox-api/sandbox/overview).
 */
export class GmiSandbox implements WorkspaceSandbox {
  /**
   * Provider identifier from the `WorkspaceSandbox` contract. Always `"gmi"`.
   */
  name = "gmi";

  status: WorkspaceSandboxStatus = "idle";

  private readonly options: GmiSandboxOptions;
  private client?: GmiClient;
  /**
   * In-flight or resolved provisioning, shared by concurrent calls and cleared on failure
   * or `destroy()`.
   */
  private sandbox?: Promise<ConnectedSandbox>;
  private current?: ConnectedSandbox;

  /**
   * The sandbox is created (or attached) lazily on the first `execute()` or `getSandbox()`.
   *
   * @throws When neither `templateId`, `snapshotId` nor `sandboxId` is set, or when both
   * `templateId` and `snapshotId` are set.
   */
  constructor(options: GmiSandboxOptions = {}) {
    const templateId = options.templateId?.trim() || undefined;
    const snapshotId = options.snapshotId?.trim() || undefined;
    const sandboxId = options.sandboxId?.trim() || undefined;
    if (!sandboxId) {
      if (templateId && snapshotId) {
        throw new Error("GmiSandbox creates a sandbox from templateId or snapshotId, not both.");
      }
      if (!templateId && !snapshotId) {
        throw new Error(
          "GmiSandbox needs a templateId or snapshotId to create a sandbox, or a sandboxId to attach to one.",
        );
      }
    }
    this.options = { ...options, templateId, snapshotId, sandboxId };
  }

  /**
   * Run one shell command in the GMI sandbox.
   *
   * GMI returns a command's output when it ends, so `onStdout` / `onStderr` are called
   * once with the full output rather than streamed.
   *
   * @throws When `options.stdin` is provided (unsupported).
   * @throws When `options.command` is missing or whitespace-only.
   */
  async execute(options: WorkspaceSandboxExecuteOptions): Promise<WorkspaceSandboxResult> {
    const startTime = Date.now();
    if (options.stdin !== undefined) {
      throw new Error("Workspace sandbox does not support stdin for this command.");
    }
    const normalized = normalizeCommandAndArgs(options.command ?? "", options.args);
    if (!normalized.command) {
      throw new Error("Sandbox command is required");
    }
    if (options.signal?.aborted) {
      return emptyResult({ aborted: true, durationMs: 0 });
    }

    const timeoutMs = resolveCallOption(
      options.timeoutMs,
      this.options.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS,
    );
    const maxOutputBytes = resolveCallOption(
      options.maxOutputBytes,
      this.options.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES,
    );

    // Provisioning keeps going for other callers; only this call stops waiting on abort.
    const abort = watchStop(options.signal, 0);
    const sandbox = await Promise.race([this.resolveSandbox(), abort.promise]).finally(
      abort.dispose,
    );
    if (typeof sandbox === "string" || options.signal?.aborted) {
      return emptyResult({ aborted: true, durationMs: Date.now() - startTime });
    }

    const envs = { ...normalizeEnv(this.options.env), ...normalizeEnv(options.env) };
    const cwd = options.cwd ?? this.options.cwd;
    const parameters: ExecParameters = {
      command: buildCommandLine(normalized.command, normalized.args),
      ...(Object.keys(envs).length > 0 && { envs }),
      ...(cwd && { cwd }),
      ...(this.options.user && { user: this.options.user }),
      execution_timeout_seconds: executionTimeoutSeconds(timeoutMs),
    };

    const { execution, stopped } = await this.runExecution(
      sandbox,
      parameters,
      timeoutMs,
      options.signal,
    );

    const stdoutRaw = execution?.stdout ?? "";
    const stderrRaw = execution?.stderr || failureMessage(execution);
    emit(options.onStdout, stdoutRaw);
    emit(options.onStderr, stderrRaw);
    const stdout = truncateOutput(stdoutRaw, maxOutputBytes);
    const stderr = truncateOutput(stderrRaw, maxOutputBytes);
    return {
      stdout: stdout.content,
      stderr: stderr.content,
      exitCode: typeof execution?.exit_code === "number" ? execution.exit_code : null,
      durationMs: Date.now() - startTime,
      timedOut: stopped === "timedOut" || execution?.status === "timed_out",
      aborted: stopped === "aborted",
      stdoutTruncated: stdout.truncated || Boolean(execution?.stdout_truncated),
      stderrTruncated: stderr.truncated || Boolean(execution?.stderr_truncated),
    };
  }

  /**
   * Delete the sandbox this instance created and clear the cached connection. An attached
   * sandbox (`sandboxId`) is left running. Best-effort: GMI also deletes a sandbox when its
   * lifetime ends.
   */
  async destroy(): Promise<void> {
    const pending = this.sandbox;
    this.sandbox = undefined;
    this.current = undefined;
    this.status = "destroyed";
    if (!pending) {
      return;
    }
    let sandbox: ConnectedSandbox;
    try {
      sandbox = await pending;
    } catch {
      return;
    }
    if (!sandbox.owned) {
      return;
    }
    try {
      await this.getClient().control("DELETE", sandboxPath(sandbox.id));
    } catch {
      // Best-effort, like the other providers.
    }
  }

  /**
   * Return `{ provider: "gmi", ... }` for diagnostics/UIs. Never includes credentials.
   */
  getInfo(): Record<string, unknown> {
    return {
      provider: "gmi",
      sandboxId: this.current?.id ?? this.options.sandboxId,
      templateId: this.options.templateId,
      snapshotId: this.options.snapshotId,
      idcName: this.current?.view.idc_name ?? this.options.idcName,
      state: this.current?.view.state,
    };
  }

  /**
   * Return the sandbox ID and its data-plane URL and token, creating or attaching the
   * sandbox on first call. Use them for GMI APIs beyond `execute()`, such as `/files`.
   */
  async getSandbox(): Promise<GmiSandboxInstance> {
    const { id, view, plane } = await this.resolveSandbox();
    return {
      id,
      dataPlaneUrl: plane.url,
      accessToken: plane.token,
      state: view.state,
      idcName: view.idc_name,
      templateId: view.template_id,
      snapshotId: view.snapshot_id,
      endAt: view.end_at,
    };
  }

  private getClient(): GmiClient {
    if (!this.client) {
      const apiKey = this.options.apiKey || process.env.GMI_SANDBOX_API_KEY;
      if (!apiKey) {
        throw new Error(
          "Missing GMI Cloud API key. Pass `apiKey` or set the GMI_SANDBOX_API_KEY environment variable. " +
            "Create one in the GMI Cloud Console (https://console.gmicloud.ai) under Access > API Keys.",
        );
      }
      this.client = new GmiClient({
        apiKey,
        baseUrl: this.options.baseUrl || process.env.GMI_SANDBOX_BASE_URL || DEFAULT_BASE_URL,
        fetch: this.options.fetch ?? globalThis.fetch,
      });
    }
    return this.client;
  }

  private resolveSandbox(): Promise<ConnectedSandbox> {
    if (!this.sandbox) {
      const pending = this.provision();
      this.sandbox = pending;
      pending.then(
        (sandbox) => {
          if (this.sandbox === pending) {
            this.current = sandbox;
            this.status = "ready";
          }
        },
        () => {
          if (this.sandbox === pending) {
            this.sandbox = undefined;
            this.status = "error";
          }
        },
      );
    }
    return this.sandbox;
  }

  /**
   * Attach to `sandboxId` (resuming it when paused) or create a sandbox, wait until it is
   * `running`, then connect to its data plane.
   */
  private async provision(): Promise<ConnectedSandbox> {
    const client = this.getClient();
    const { sandboxId } = this.options;
    if (sandboxId) {
      const { data } = await client.control<Envelope<GmiSandboxView>>(
        "GET",
        sandboxPath(sandboxId),
      );
      if (data.state === "paused") {
        await client.control("POST", `${sandboxPath(sandboxId)}/resume`);
      }
      return { ...(await this.connectWhenRunning(sandboxId)), owned: false };
    }

    const idcName = this.options.idcName || process.env.GMI_SANDBOX_IDC_NAME;
    const { data } = await client.control<Envelope<GmiSandboxView>>("POST", "/sandboxes", {
      ...(this.options.templateId
        ? { template_id: this.options.templateId }
        : { snapshot_id: this.options.snapshotId }),
      ...(idcName && { idc_name: idcName }),
      ...(this.options.lifetimeSeconds !== undefined && {
        timeout: this.options.lifetimeSeconds,
      }),
      ...(this.options.metadata && { metadata: this.options.metadata }),
    });
    try {
      return { ...(await this.connectWhenRunning(data.id)), owned: true };
    } catch (error) {
      // Don't leave a billed sandbox behind that nothing has a handle on.
      await client.control("DELETE", sandboxPath(data.id)).catch(() => undefined);
      throw error;
    }
  }

  private async connectWhenRunning(id: string): Promise<Omit<ConnectedSandbox, "owned">> {
    const view = await this.waitUntilRunning(id);
    const { data } = await this.getClient().control<
      Envelope<GmiSandboxView & { sandbox_access_token?: string }>
    >("POST", `${sandboxPath(id)}/connect`, {});
    if (!data.sandbox_key || !data.domain || !data.sandbox_access_token) {
      throw new Error(`GMI Cloud connect for sandbox ${id} returned no data-plane host or token`);
    }
    const { sandbox_access_token: token, ...connected } = data;
    return {
      id,
      view: { ...view, ...connected },
      plane: { url: `https://${data.sandbox_key}.${data.domain}`, token },
    };
  }

  /**
   * Poll `GET /sandboxes/{id}` until the sandbox is `running`. Network errors, rate limits
   * and server errors are retried until `readyTimeoutMs` runs out.
   */
  private async waitUntilRunning(id: string): Promise<GmiSandboxView> {
    const client = this.getClient();
    const timeoutMs = this.options.readyTimeoutMs ?? DEFAULT_READY_TIMEOUT_MS;
    const deadline = Date.now() + timeoutMs;
    let lastState = "unknown";
    for (let delay = POLL_INITIAL_DELAY_MS; ; delay = nextDelay(delay, POLL_MAX_DELAY_MS)) {
      let view: GmiSandboxView | undefined;
      try {
        const remainingMs = Math.min(
          REQUEST_TIMEOUT_MS,
          Math.max(1, Math.floor(deadline - Date.now())),
        );
        view = (
          await client.control<Envelope<GmiSandboxView>>(
            "GET",
            sandboxPath(id),
            undefined,
            remainingMs,
          )
        ).data;
      } catch (error) {
        if (!isTransientError(error) || Date.now() + delay > deadline) {
          throw error;
        }
      }
      if (view?.state === "running") {
        return view;
      }
      if (view?.state && FATAL_SANDBOX_STATES.has(view.state)) {
        throw new Error(`GMI Cloud sandbox ${id} is ${view.state}${reasonOf(view)}`);
      }
      lastState = view?.state ?? lastState;
      if (Date.now() + delay > deadline) {
        break;
      }
      await sleep(delay);
    }
    throw new Error(
      `GMI Cloud sandbox ${id} is still ${lastState} after ${Math.round(timeoutMs / 1000)} s`,
    );
  }

  /**
   * A data-plane call. A token GMI re-signed (401) is fetched again once with connect,
   * unless `canRetry` says the call no longer wants the request repeated.
   */
  private async dataPlane<T>(
    sandbox: ConnectedSandbox,
    method: string,
    path: string,
    options?: { query?: Record<string, string | number>; body?: unknown },
    canRetry: () => boolean = () => true,
  ): Promise<T> {
    const client = this.getClient();
    try {
      return await client.data<T>(sandbox.plane, method, path, options);
    } catch (error) {
      if (!isStatus(error, 401) || !canRetry()) {
        throw error;
      }
      const reconnected = await this.connectWhenRunning(sandbox.id);
      sandbox.plane = reconnected.plane;
      sandbox.view = reconnected.view;
      if (!canRetry()) {
        throw error;
      }
      return client.data<T>(sandbox.plane, method, path, options);
    }
  }

  /**
   * `POST /executions` waits up to 25 s for the result; a longer command is polled with
   * `GET /executions/{id}`. When the call times out or is aborted, GMI is asked to cancel
   * the execution (best-effort), which stops the command and every process it started.
   */
  private async runExecution(
    sandbox: ConnectedSandbox,
    parameters: ExecParameters,
    timeoutMs: number,
    signal: AbortSignal | undefined,
  ): Promise<ExecutionOutcome> {
    const stop = watchStop(signal, timeoutMs);
    const giveUpAt = Date.now() + parameters.execution_timeout_seconds * 1000 + EXECUTION_GRACE_MS;
    try {
      const started = this.dataPlane<GmiExecution>(
        sandbox,
        "POST",
        "/executions",
        {
          query: { wait: "true", wait_timeout_seconds: waitTimeoutSeconds(timeoutMs) },
          body: { action: "exec", parameters },
        },
        () => !stop.isStopped(),
      );
      const first = await Promise.race([started, stop.promise]);
      if (typeof first === "string") {
        // The command may already be running: cancel it once its ID is known.
        started.then(
          (execution) => this.cancel(sandbox, execution),
          () => undefined,
        );
        return { stopped: first };
      }

      let execution = first;
      for (
        let delay = POLL_INITIAL_DELAY_MS;
        !TERMINAL_EXECUTION_STATES.has(execution.status);
        delay = nextDelay(delay, POLL_MAX_DELAY_MS)
      ) {
        if (Date.now() > giveUpAt) {
          throw new Error(
            `GMI Cloud execution ${execution.execution_id} is still ${execution.status} past its time limit`,
          );
        }
        const last = execution;
        const next = await Promise.race([
          sleep(delay).then(() => (stop.isStopped() ? last : this.poll(sandbox, last, giveUpAt))),
          stop.promise,
        ]);
        if (typeof next === "string") {
          return { execution: await this.cancelBriefly(sandbox, execution), stopped: next };
        }
        execution = next;
      }
      return { execution };
    } finally {
      stop.dispose();
    }
  }

  /**
   * `GET /executions/{id}`. A transient error keeps the last known state so the next poll
   * retries, until `giveUpAt`.
   */
  private async poll(
    sandbox: ConnectedSandbox,
    execution: GmiExecution,
    giveUpAt: number,
  ): Promise<GmiExecution> {
    try {
      return await this.dataPlane<GmiExecution>(
        sandbox,
        "GET",
        `/executions/${encodeURIComponent(execution.execution_id)}`,
      );
    } catch (error) {
      if (!isTransientError(error) || Date.now() > giveUpAt) {
        throw error;
      }
      return execution;
    }
  }

  /**
   * Request a cancel but wait at most `CANCEL_WAIT_MS` for GMI's answer, so a slow cancel
   * does not hold up a call that already stopped. The cancel itself keeps going.
   */
  private async cancelBriefly(
    sandbox: ConnectedSandbox,
    execution: GmiExecution,
  ): Promise<GmiExecution> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fallback = new Promise<GmiExecution>((resolve) => {
      timer = setTimeout(() => resolve(execution), CANCEL_WAIT_MS);
    });
    try {
      return await Promise.race([this.cancel(sandbox, execution), fallback]);
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Best-effort `POST /executions/{id}/cancel`; resolves to the cancelled execution, or the
   * last known one when the cancel fails.
   */
  private async cancel(sandbox: ConnectedSandbox, execution: GmiExecution): Promise<GmiExecution> {
    try {
      return await this.dataPlane<GmiExecution>(
        sandbox,
        "POST",
        `/executions/${encodeURIComponent(execution.execution_id)}/cancel`,
      );
    } catch {
      return execution;
    }
  }
}

function sandboxPath(id: string): string {
  return `/sandboxes/${encodeURIComponent(id)}`;
}

function reasonOf(view: GmiSandboxView): string {
  const why = view.failure ?? view.deletion;
  if (!why?.code) {
    return "";
  }
  return ` (${why.code}${why.message ? `: ${why.message}` : ""})`;
}

/**
 * Pick the per-call value when provided, otherwise the configured fallback. Negative call
 * values are clamped to `0`.
 */
function resolveCallOption(callValue: number | undefined, fallback: number): number {
  return callValue === undefined ? fallback : Math.max(0, callValue);
}

/**
 * `parameters.execution_timeout_seconds` for a call timeout: whole seconds within GMI's
 * 1-3600 s range. A disabled timeout (`0`) uses the longest one.
 */
function executionTimeoutSeconds(timeoutMs: number): number {
  if (timeoutMs <= 0) {
    return MAX_EXECUTION_TIMEOUT_SECONDS;
  }
  return Math.min(
    MAX_EXECUTION_TIMEOUT_SECONDS,
    Math.max(MIN_EXECUTION_TIMEOUT_SECONDS, Math.ceil(timeoutMs / 1000)),
  );
}

/**
 * How long `POST /executions?wait=true` may hold the request: at most 25 s, and no longer
 * than the call's timeout.
 */
function waitTimeoutSeconds(timeoutMs: number): number {
  if (timeoutMs <= 0) {
    return MAX_WAIT_TIMEOUT_SECONDS;
  }
  return Math.min(MAX_WAIT_TIMEOUT_SECONDS, Math.max(1, Math.ceil(timeoutMs / 1000)));
}

/**
 * Resolves when `signal` aborts or `timeoutMs` passes; never when neither is set.
 */
function watchStop(
  signal: AbortSignal | undefined,
  timeoutMs: number,
): { promise: Promise<StopReason>; isStopped: () => boolean; dispose: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;
  let stopped = false;
  const promise = new Promise<StopReason>((resolve) => {
    const stop = (reason: StopReason) => {
      stopped = true;
      resolve(reason);
    };
    if (timeoutMs > 0) {
      timer = setTimeout(() => stop("timedOut"), timeoutMs);
    }
    if (signal) {
      onAbort = () => stop("aborted");
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
  return {
    promise,
    isStopped: () => stopped,
    dispose: () => {
      clearTimeout(timer);
      if (signal && onAbort) {
        signal.removeEventListener("abort", onAbort);
      }
    },
  };
}

function failureMessage(execution: GmiExecution | undefined): string {
  return execution?.failure_reason
    ? `GMI Cloud could not run the command: ${execution.failure_reason}`
    : "";
}

function emit(callback: ((chunk: string) => void) | undefined, chunk: string): void {
  if (!callback || chunk.length === 0) {
    return;
  }
  try {
    callback(chunk);
  } catch {
    // ignore streaming callback errors
  }
}

function emptyResult({
  aborted,
  durationMs,
}: { aborted: boolean; durationMs: number }): WorkspaceSandboxResult {
  return {
    stdout: "",
    stderr: "",
    exitCode: null,
    durationMs,
    timedOut: false,
    aborted,
    stdoutTruncated: false,
    stderrTruncated: false,
  };
}
