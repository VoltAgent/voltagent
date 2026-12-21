import type { Boxd, BoxdOptions, Machine, MachineCreateParams } from "@boxd-sh/sdk";

/**
 * What {@link BoxdSandbox.getSandbox} returns: the boxd client and the machine
 * the sandbox runs commands in. Use them for boxd APIs beyond `execute()`, for
 * example `client.machines.files.upload(machine.id, path, data)` or
 * `client.machines.fork(machine.id)`.
 */
export type BoxdSandboxInstance = {
  client: Boxd;
  machine: Machine;
};

/**
 * What {@link BoxdSandbox.destroy} does with the machine.
 *
 * - `"delete"`: delete it. The disk and everything on it are gone.
 * - `"hibernate"`: hibernate it. Memory and disk are kept, it uses no CPU,
 *   and a later sandbox can attach to it with `machineId`.
 * - `"keep"`: leave it as it is.
 */
export type BoxdSandboxDestroyAction = "delete" | "hibernate" | "keep";

export type BoxdSandboxOptions = {
  /**
   * boxd API key. Defaults to the `BOXD_API_KEY` environment variable, read
   * by the boxd SDK.
   */
  apiKey?: string;
  /**
   * Organization (name or id) to create the machine in. Defaults to the
   * `BOXD_ORG` environment variable. Unset creates a personal machine.
   */
  org?: string;
  /**
   * Region to create the machine in and run commands in (`"fra"`, `"nyc"`).
   * Defaults to the `BOXD_REGION` environment variable, then the API's default.
   */
  region?: string;
  /** API endpoint. Defaults to the `BOXD_BASE_URL` environment variable, then production. */
  baseURL?: string;
  /** Extra options for the `Boxd` client constructor. */
  clientOptions?: BoxdOptions;
  /**
   * A `Boxd` client to use instead of creating one. The sandbox never closes
   * a client it did not create, so one client can serve many sandboxes.
   */
  client?: Boxd;
  /**
   * Id of an existing machine to run commands in. No machine is created. A
   * stopped machine is started first.
   */
  machineId?: string;
  /**
   * Params for `client.machines.create()` when the sandbox creates the
   * machine: `name`, `labels`, `config` (size, auto-suspend), `fromSnapshot`,
   * `spec` and more. `org`, `region` and `isolated` from the options above
   * fill in what this leaves unset.
   */
  createParams?: MachineCreateParams;
  /**
   * Create the machine isolated: no access to other machines in the org and
   * no boxd credentials inside it. Default `true`, because agents run
   * commands a model chose. Ignored when `createParams.spec` is set (the spec
   * decides) or when `machineId` is set.
   */
  isolated?: boolean;
  /**
   * How long to wait for a new or started machine to accept commands, in
   * milliseconds. Default `120000`.
   */
  readyTimeoutMs?: number;
  /**
   * What `destroy()` does with the machine. Default `"delete"` for a machine
   * the sandbox created and `"keep"` for one given with `machineId`.
   */
  onDestroy?: BoxdSandboxDestroyAction;
  /** Environment variables for every `execute()` call. Per-call `env` wins. */
  env?: Record<string, string>;
  /** Default working directory for `execute()`. Per-call `cwd` wins. */
  cwd?: string;
  /** Default command timeout in milliseconds. Default `60000`. `0` disables it. */
  defaultTimeoutMs?: number;
  /** Max bytes of stdout and of stderr kept per call. Default 5 MiB. */
  maxOutputBytes?: number;
};
