/** Keeps the first `maxBytes` of a stream and passes every chunk on to `onChunk`. */
export class OutputBuffer {
  private readonly chunks: string[] = [];
  private remainingBytes: number;
  truncated = false;

  constructor(
    maxBytes: number,
    private readonly onChunk?: (chunk: string) => void,
  ) {
    this.remainingBytes = Math.floor(maxBytes);
  }

  append(chunk: string): void {
    if (chunk.length === 0) {
      return;
    }
    try {
      this.onChunk?.(chunk);
    } catch {
      // ignore streaming callback errors
    }

    if (this.remainingBytes === 0) {
      this.truncated = true;
      return;
    }
    const data = Buffer.from(chunk, "utf-8");
    if (data.length <= this.remainingBytes) {
      this.chunks.push(chunk);
      this.remainingBytes -= data.length;
      return;
    }

    // Do not cut a multi-byte character in half.
    let end = this.remainingBytes;
    while (end > 0 && (data[end] & 0xc0) === 0x80) {
      end -= 1;
    }
    this.chunks.push(data.subarray(0, end).toString("utf-8"));
    this.remainingBytes = 0;
    this.truncated = true;
  }

  toString(): string {
    return this.chunks.join("");
  }
}
