/**
 * Default control-plane base URL, the same one the official GMI Sandbox SDK uses.
 */
export const DEFAULT_BASE_URL = "https://console.gmicloud.ai/api/v2";

/**
 * Default `defaultTimeoutMs` (60 seconds).
 */
export const DEFAULT_TIMEOUT_MS = 60_000;

/**
 * Default `maxOutputBytes` (5 MiB).
 */
export const DEFAULT_MAX_OUTPUT_BYTES = 5 * 1024 * 1024;

/**
 * Default `readyTimeoutMs` (5 minutes), matching the GMI Sandbox SDK's wait timeout.
 */
export const DEFAULT_READY_TIMEOUT_MS = 300_000;

/**
 * Per-request timeout for control- and data-plane calls.
 */
export const REQUEST_TIMEOUT_MS = 60_000;

/**
 * Bounds GMI accepts for `parameters.execution_timeout_seconds` on `POST /executions`.
 */
export const MIN_EXECUTION_TIMEOUT_SECONDS = 1;
export const MAX_EXECUTION_TIMEOUT_SECONDS = 3600;

/**
 * The longest the data plane holds a `POST /executions?wait=true` request open.
 */
export const MAX_WAIT_TIMEOUT_SECONDS = 25;

/**
 * Extra time past the execution timeout before polling gives up on a lost result.
 */
export const EXECUTION_GRACE_MS = 60_000;

/**
 * How long a call that timed out or was aborted waits for GMI to answer its cancel request.
 */
export const CANCEL_WAIT_MS = 5_000;

/**
 * Polling backoff for sandbox state and execution status (same as the GMI Sandbox SDK).
 */
export const POLL_INITIAL_DELAY_MS = 250;
export const POLL_MAX_DELAY_MS = 2_000;
