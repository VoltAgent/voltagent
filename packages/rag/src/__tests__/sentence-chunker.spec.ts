import { describe, expect, it } from "vitest";
import { SentenceChunker } from "../chunkers/sentence-chunker";

describe("SentenceChunker", () => {
  it("groups sentences under token budget", () => {
    const chunker = new SentenceChunker();
    const text =
      "First sentence is short. Second sentence is also short. This third one is a bit longer so it should force a new chunk.";
    const chunks = chunker.chunk(text, { maxTokens: 10 });

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    const allText = chunks.map((c) => c.content).join(" ");
    expect(allText).toContain("First sentence is short");
    expect(allText).toContain("Second sentence");
    expect(allText).toContain("This third one");
  });

  it("handles maxTokens of 1 by splitting every sentence", () => {
    const chunker = new SentenceChunker();
    const text = "A. B. C.";
    const chunks = chunker.chunk(text, { maxTokens: 1 });
    expect(chunks.length).toBeGreaterThanOrEqual(3);
    expect(chunks.every((c) => (c.tokens ?? 0) <= 2)).toBe(true);
  });

  it("returns empty for whitespace-only input", () => {
    const chunker = new SentenceChunker();
    expect(chunker.chunk("   ", { maxTokens: 5 })).toEqual([]);
  });

  it("returns content that matches the reported source range", () => {
    const chunker = new SentenceChunker();
    const text = "foo.bar baz.qux end.";
    const chunks = chunker.chunk(text, { maxTokens: 3 });

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(text.slice(chunk.start, chunk.end)).toBe(chunk.content);
    }
  });

  it("does not pull paragraph newlines into a chunk whose range excludes them", () => {
    const chunker = new SentenceChunker();
    const text = "First sentence.\n\nSecond sentence! Last one?";
    const chunks = chunker.chunk(text, { maxTokens: 3 });

    for (const chunk of chunks) {
      expect(text.slice(chunk.start, chunk.end)).toBe(chunk.content);
    }
  });
});
