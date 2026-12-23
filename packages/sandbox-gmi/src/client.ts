import { safeStringify } from "@voltagent/internal";
import { REQUEST_TIMEOUT_MS } from "./constants";

/**
 * An error answer from the GMI control or data plane (`{ code, message, request_id }`).
 */
export class GmiApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly requestId?: string;

  constructor(status: number, message: string, code?: string, requestId?: string) {
    super(message);
    this.name = "GmiApiError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

/**
 * A sandbox as the control plane describes it (`GET /sandboxes/{id}`).
 */
export type GmiSandboxView = {
  id: string;
  state?: string;
  sandbox_key?: string;
  domain?: string;
  idc_name?: string;
  template_id?: string;
  snapshot_id?: string;
  end_at?: string;
  failure?: { code?: string; message?: string };
  deletion?: { code?: string; message?: string };
};

/**
 * One command run in a sandbox (`POST /executions`, `GET /executions/{id}`).
 */
export type GmiExecution = {
  execution_id: string;
  status: string;
  exit_code?: number | null;
  stdout?: string | null;
  stderr?: string | null;
  stdout_truncated?: boolean;
  stderr_truncated?: boolean;
  failure_reason?: string;
};

/**
 * Host and credential of one sandbox's data plane.
 */
export type GmiDataPlane = {
  url: string;
  token: string;
};

type Query = Record<string, string | number | undefined>;

export type GmiClientOptions = {
  apiKey: string;
  baseUrl: string;
  fetch: typeof fetch;
};

/**
 * Minimal client for the two GMI Sandbox REST planes: the control plane
 * (`Authorization: Bearer <API key>`) and a sandbox's data plane (`X-Access-Token`).
 */
export class GmiClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: GmiClientOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.fetchImpl = options.fetch;
  }

  /**
   * A JSON call to the control plane. `timeoutMs` caps this request (default 60 s).
   */
  control<T>(method: string, path: string, body?: unknown, timeoutMs?: number): Promise<T> {
    return this.request<T>(
      method,
      `${this.baseUrl}${path}`,
      path,
      {
        Authorization: `Bearer ${this.apiKey}`,
      },
      body,
      timeoutMs,
    );
  }

  /**
   * A JSON call to one sandbox's data plane.
   */
  data<T>(
    plane: GmiDataPlane,
    method: string,
    path: string,
    options: { query?: Query; body?: unknown } = {},
  ): Promise<T> {
    return this.request<T>(
      method,
      withQuery(`${plane.url}${path}`, options.query),
      path,
      { "X-Access-Token": plane.token },
      options.body,
    );
  }

  private async request<T>(
    method: string,
    url: string,
    path: string,
    auth: Record<string, string>,
    body: unknown,
    timeoutMs = REQUEST_TIMEOUT_MS,
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "User-Agent": "@voltagent/sandbox-gmi",
      ...auth,
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    const response = await this.fetchImpl(url, {
      method,
      headers,
      body: body === undefined ? undefined : safeStringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await response.text();
    const payload = parseJson(text);
    if (!response.ok) {
      throw toApiError(response.status, `${method} ${path}`, payload, text);
    }
    return payload as T;
  }
}

/**
 * Whether a failed call may succeed when repeated: a network error, timeout,
 * rate limit (429) or server error (5xx).
 */
export function isTransientError(error: unknown): boolean {
  if (error instanceof GmiApiError) {
    return error.status === 429 || error.status >= 500;
  }
  return true;
}

export function isStatus(error: unknown, status: number): boolean {
  return error instanceof GmiApiError && error.status === status;
}

function withQuery(url: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

function parseJson(text: string): unknown {
  if (!text) {
    return {};
  }
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function toApiError(status: number, what: string, payload: unknown, text: string): GmiApiError {
  const body = (payload && typeof payload === "object" ? payload : {}) as {
    code?: string;
    message?: string;
    error?: string;
    request_id?: string;
  };
  const reason = body.message || body.error || text.slice(0, 300) || `HTTP ${status}`;
  const code = body.code ? ` (${body.code})` : "";
  return new GmiApiError(
    status,
    `GMI Cloud ${what} failed: ${reason}${code}`,
    body.code,
    body.request_id,
  );
}
