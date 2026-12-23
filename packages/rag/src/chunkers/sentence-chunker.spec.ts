import { describe, expect, it } from "vitest";
import { SentenceChunker } from "./sentence-chunker";

describe("SentenceChunker", () => {
  it("preserves lone-surrogate source text", () => {
    const source = "hello\uD800 world.";
    const chunks = new SentenceChunker().chunk(source, { maxTokens: 1 });

    expect(chunks.map((chunk) => chunk.content).join("")).toBe(source);
  });
});
