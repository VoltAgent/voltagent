import type { WorkspaceSandboxExecuteOptions } from "@voltagent/core";

/**
 * Charset that is safe to leave unquoted in `sh -c`.
 */
const SAFE_SHELL_ARG = /^[A-Za-z0-9_./:@+=-]+$/;

/**
 * Quote a single shell argument so it survives `sh -c` evaluation.
 */
export function escapeShellArg(value: string): string {
  if (value.length === 0) {
    return "''";
  }
  if (SAFE_SHELL_ARG.test(value)) {
    return value;
  }
  return `'${value.replace(/'/g, "'\\''")}'`;
}

/**
 * Join a command and its arguments into a shell-safe command line.
 */
export function buildCommandLine(command: string, args?: string[]): string {
  return [command, ...(args ?? [])].map(escapeShellArg).join(" ");
}

/**
 * Drop nullish entries and string-coerce the rest.
 */
export function normalizeEnv(env?: WorkspaceSandboxExecuteOptions["env"]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(env ?? {})) {
    if (value !== undefined && value !== null) {
      result[key] = String(value);
    }
  }
  return result;
}

/**
 * Truncate a UTF-8 string to at most `maxBytes` bytes without splitting a codepoint.
 */
export function truncateOutput(
  value: string,
  maxBytes: number,
): { content: string; truncated: boolean } {
  if (value.length === 0) {
    return { content: "", truncated: false };
  }
  if (maxBytes <= 0) {
    return { content: "", truncated: true };
  }
  if (Buffer.byteLength(value, "utf-8") <= maxBytes) {
    return { content: value, truncated: false };
  }
  const data = Buffer.from(value, "utf-8");
  let end = Math.floor(maxBytes);
  while (end > 0 && (data[end] & 0xc0) === 0x80) {
    end--;
  }
  return { content: data.subarray(0, end).toString("utf-8"), truncated: true };
}

/**
 * Resolve after `ms` milliseconds.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Next delay of an exponential backoff capped at `max`.
 */
export function nextDelay(delay: number, max: number): number {
  return Math.min(delay * 2, max);
}
