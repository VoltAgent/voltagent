const SAFE_SHELL_ARG = /^[A-Za-z0-9_./:@+=-]+$/;

/**
 * Quote one argument for a POSIX shell. Empty becomes `''`, a safe word stays
 * as it is, anything else is single-quoted.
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
 * Join a program and its arguments into one shell command line, each part
 * quoted. Shell syntax such as pipes only works through `sh -c '...'`.
 */
export function buildCommandLine(command: string, args?: string[]): string {
  return [command, ...(args ?? [])].map(escapeShellArg).join(" ");
}

/**
 * Drop `undefined` and `null` values and turn the rest into strings.
 */
export function normalizeEnv(env?: Record<string, string | undefined>): Record<string, string> {
  const result: Record<string, string> = {};
  if (!env) {
    return result;
  }
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined || value === null) {
      continue;
    }
    result[key] = String(value);
  }
  return result;
}

/**
 * Collects one output stream up to `maxBytes` and forwards each chunk, decoded
 * as UTF-8, to an optional listener. A listener that throws is ignored.
 */
export class OutputCollector {
  private readonly chunks: Uint8Array[] = [];
  private size = 0;
  private truncatedFlag = false;
  private seenBytes = false;
  private ended = false;
  private readonly decoder = new TextDecoder("utf-8");

  constructor(
    private readonly maxBytes: number,
    private readonly listener?: (chunk: string) => void,
  ) {}

  /** Whether any byte arrived, kept or not. */
  get received(): boolean {
    return this.seenBytes;
  }

  get truncated(): boolean {
    return this.truncatedFlag;
  }

  push(chunk: Uint8Array): void {
    if (chunk.length === 0) {
      return;
    }
    this.seenBytes = true;
    this.emit(this.decoder.decode(chunk, { stream: true }));

    const remaining = this.maxBytes - this.size;
    if (remaining <= 0) {
      this.truncatedFlag = true;
      return;
    }
    if (chunk.length > remaining) {
      this.chunks.push(chunk.subarray(0, remaining));
      this.size += remaining;
      this.truncatedFlag = true;
      return;
    }
    this.chunks.push(chunk);
    this.size += chunk.length;
  }

  /** Flush the listener's decoder when the stream has ended. Safe to call twice. */
  end(): void {
    if (this.ended) {
      return;
    }
    this.ended = true;
    this.emit(this.decoder.decode());
  }

  /**
   * The kept bytes as a string. When the output was cut, the cut is moved back
   * to a UTF-8 character boundary so no partial character is returned.
   */
  toString(): string {
    if (this.size === 0) {
      return "";
    }
    const data = Buffer.concat(this.chunks, this.size);
    const end = this.truncatedFlag ? completeLength(data) : data.length;
    return data.subarray(0, end).toString("utf-8");
  }

  private emit(text: string): void {
    if (!this.listener || text.length === 0) {
      return;
    }
    try {
      this.listener(text);
    } catch {
      // A failing listener must not break the command.
    }
  }
}

/**
 * Length of `data` without a UTF-8 character that was cut off at its end.
 */
export function completeLength(data: Uint8Array): number {
  let lead = data.length - 1;
  while (lead >= 0 && data.length - lead <= 4 && (data[lead] & 0xc0) === 0x80) {
    lead -= 1;
  }
  if (lead < 0) {
    return data.length;
  }
  const byte = data[lead];
  const width = byte >= 0xf0 ? 4 : byte >= 0xe0 ? 3 : byte >= 0xc0 ? 2 : 1;
  return data.length - lead < width ? lead : data.length;
}

/**
 * Read every chunk of `source` into `collector`. Stream errors end the read
 * quietly: the exec call itself reports the failure.
 */
export async function drain(
  source: AsyncIterable<Uint8Array>,
  collector: OutputCollector,
): Promise<void> {
  try {
    for await (const chunk of source) {
      collector.push(chunk);
    }
  } catch {
    // The exec result carries the error.
  } finally {
    collector.end();
  }
}
