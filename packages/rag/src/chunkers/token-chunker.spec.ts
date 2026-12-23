import { describe, expect, it } from "vitest";
import { TokenChunker } from "./token-chunker";

describe("TokenChunker", () => {
  it("preserves source text containing a lone surrogate", () => {
    const source = "hello\uD800 world";
    const chunks = new TokenChunker().chunk(source, { maxTokens: 1 });

    expect(chunks.map((chunk) => chunk.content).join("")).toBe(source);
  });
});
