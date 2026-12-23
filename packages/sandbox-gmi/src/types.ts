/**
 * Constructor options for {@link GmiSandbox}.
 *
 * A sandbox is created from `templateId` or `snapshotId` on the first `execute()`,
 * or an existing one is attached with `sandboxId`.
 */
export interface GmiSandboxOptions {
  /**
   * GMI Cloud API key. Falls back to the `GMI_SANDBOX_API_KEY` environment variable.
   */
  apiKey?: string;
  /**
   * Control-plane base URL. Falls back to `GMI_SANDBOX_BASE_URL`, then
   * `https://console.gmicloud.ai/api/v2`.
   */
  baseUrl?: string;
  /**
   * IDC (region) new sandboxes are created in, e.g. `us-central-iowa16`. Falls back to
   * `GMI_SANDBOX_IDC_NAME`, then the organization's default IDC.
   */
  idcName?: string;
  /**
   * Template the sandbox is created from. Set exactly one of `templateId` or `snapshotId`
   * unless `sandboxId` is set.
   */
  templateId?: string;
  /**
   * Snapshot the sandbox is created from.
   */
  snapshotId?: string;
  /**
   * Attach to an existing sandbox instead of creating one. A paused sandbox is resumed.
   * `destroy()` leaves an attached sandbox running.
   */
  sandboxId?: string;
  /**
   * Lifetime of a created sandbox in seconds, sent as `timeout` on create. GMI deletes the
   * sandbox when it runs out. GMI's default is 300.
   */
  lifetimeSeconds?: number;
  /**
   * Metadata labels attached to a created sandbox.
   */
  metadata?: Record<string, string>;
  /**
   * Environment variables for every command. Per-call `env` values override them.
   */
  env?: Record<string, string>;
  /**
   * Default working directory. Per-call `cwd` overrides it.
   */
  cwd?: string;
  /**
   * User commands run as. Defaults to the sandbox's default user.
   */
  user?: string;
  /**
   * Default command timeout in milliseconds. Per-call `timeoutMs` overrides it.
   * Default: `60_000`. `0` uses GMI's longest execution timeout (1 hour).
   */
  defaultTimeoutMs?: number;
  /**
   * Maximum bytes of stdout/stderr kept per stream. Default: `5 * 1024 * 1024` (5 MiB).
   * GMI itself keeps at most 1 MiB per stream.
   */
  maxOutputBytes?: number;
  /**
   * How long to wait for the sandbox to reach `running` after create or resume, in
   * milliseconds. Default: `300_000`.
   */
  readyTimeoutMs?: number;
  /**
   * Custom `fetch` implementation. Defaults to `globalThis.fetch`.
   */
  fetch?: typeof fetch;
}

/**
 * The sandbox `getSandbox()` resolves to: its ID plus the host and token of its data plane,
 * for GMI APIs `execute()` does not cover (files, shell, port traffic).
 */
export interface GmiSandboxInstance {
  /**
   * Control-plane sandbox ID.
   */
  id: string;
  /**
   * Data-plane base URL, `https://{sandbox_key}.{domain}`.
   */
  dataPlaneUrl: string;
  /**
   * Data-plane credential, sent as the `X-Access-Token` header.
   */
  accessToken: string;
  /**
   * Last known lifecycle state, e.g. `running`.
   */
  state?: string;
  idcName?: string;
  templateId?: string;
  snapshotId?: string;
  /**
   * When GMI deletes the sandbox (ISO 8601).
   */
  endAt?: string;
}
