import { describe, expect, it } from "vitest";
import { RecursiveChunker } from "./recursive-chunker";
import { defaultTokenizer } from "../utils/tokenizer";

describe("RecursiveChunker", () => {
  it("splits long paragraphs then falls back to sentence/token chunking", () => {
    const text = [
      "Paragraph one short.",
      "Paragraph two is intentionally very long and will need to be broken down into multiple sentences to respect the token limits set on the chunker. It keeps going to make sure we pass the threshold.",
    ].join("\n\n");

    const chunker = new RecursiveChunker();
    const chunks = chunker.chunk(text, { maxTokens: 12 });

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks[0]?.content).toContain("Paragraph one short");
    expect(chunks.some((c) => c.content.includes("Paragraph two"))).toBe(true);
  });

  it("preserves Unicode characters when calculating token overlap", () => {
    const chunker = new RecursiveChunker(defaultTokenizer);

    const chunks = chunker.chunk("Intro\n\nhello \u{1F680} world", {
      maxTokens: 100,
      overlapTokens: 2,
    });

    const overlap = chunks.find(
      (chunk) => chunk.label === "recursive-overlap",
    );

    expect(overlap?.content).toBe("hello \u{1F680}");
  });

  it("avoids invalid overlap for non-round-tripping UTF-16 text", () => {
    const chunker = new RecursiveChunker(defaultTokenizer);

    const chunks = chunker.chunk("Intro\n\n\uD800hello world", {
      maxTokens: 100,
      overlapTokens: 1,
    });

    const overlap = chunks.find(
      (chunk) => chunk.label === "recursive-overlap",
    );

    expect(overlap).toBeUndefined();
  });

  it("floors fractional overlap token counts", () => {
    const chunker = new RecursiveChunker(defaultTokenizer);

    const chunks = chunker.chunk("Intro\n\nDelta epsilon zeta", {
      maxTokens: 100,
      overlapTokens: 1.5,
    });

    const overlap = chunks.find(
      (chunk) => chunk.label === "recursive-overlap",
    );

    expect(overlap?.content).toBe("Delta");
  });

  it("applies overlap tokens between chunks when configured", () => {
    const text = "First part is here. Second part follows soon. Third part concludes.";
    const chunker = new RecursiveChunker();
    const chunks = chunker.chunk(text, { maxTokens: 6, overlapTokens: 3 });
    const overlap = chunks.filter((c) => c.label?.includes("overlap"));
    expect(overlap.length).toBeGreaterThan(0);
  });

  it("uses token-based overlap for paragraph chunks", () => {
    const tokenizer = {
      tokenize: (text: string) => {
        const tokens: { value: string; start: number; end: number }[] = [];
        const regex = /\S+/g;

        for (
          let match = regex.exec(text);
          match !== null;
          match = regex.exec(text)
        ) {
          tokens.push({
            value: match[0],
            start: match.index,
            end: match.index + match[0].length,
          });
        }

        return tokens;
      },
      countTokens: (text: string) => text.match(/\S+/g)?.length ?? 0,
    };

    const chunker = new RecursiveChunker(tokenizer);

    const chunks = chunker.chunk(
      "Alpha beta gamma\n\nDelta epsilon zeta",
      { maxTokens: 10, overlapTokens: 3 },
    );

    const overlap = chunks.find(
      (chunk) => chunk.label === "recursive-overlap",
    );

    expect(overlap?.content).toBe("Delta epsilon zeta");
  });
});
