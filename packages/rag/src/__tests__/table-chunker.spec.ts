import { describe, expect, it } from "vitest";
import { TableChunker } from "../chunkers/table-chunker";
import { whitespaceTokenizer } from "../utils/tokenizer";

describe("TableChunker", () => {
  it("extracts tables separately from prose", () => {
    const text = `Intro text before table.
| col1 | col2 |
| val1 | val2 |
| val3 | val4 |

Closing paragraph after.`;

    const chunker = new TableChunker();
    const chunks = chunker.chunk(text, { maxTokens: 50 });

    const tableChunk = chunks.find((c) => c.metadata?.type === "table");
    const proseChunks = chunks.filter((c) => c.metadata?.type !== "table");

    expect(tableChunk?.content.trim().startsWith("| col1")).toBe(true);
    expect(proseChunks.some((c) => c.content.includes("Intro text before table"))).toBe(true);
    expect(proseChunks.some((c) => c.content.includes("Closing paragraph"))).toBe(true);
  });

  it("ignores non-table lines and handles CSV-style tables", () => {
    const text = `Hello world
name,age,city
alice,30,rome
bob,25,london
Trailing text`;
    const chunker = new TableChunker();
    const chunks = chunker.chunk(text, { maxTokens: 20 });
    expect(chunks.some((c) => c.metadata?.type === "table")).toBe(true);
    expect(chunks.some((c) => c.content.includes("Hello world"))).toBe(true);
  });

  it("reports source ranges relative to the original input", () => {
    const text = "Intro.\n| name | value |\n| apple | green |\nClosing sentence.";
    const chunker = new TableChunker(whitespaceTokenizer);
    const chunks = chunker.chunk(text, { maxTokens: 4 });

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(text.slice(chunk.start, chunk.end)).toBe(chunk.content);
    }
  });

  it("keeps prose ranges anchored after a table that fits in one chunk", () => {
    const text = "Lead.\n| a | b |\n| 1 | 2 |\nTail text here.";
    const chunker = new TableChunker(whitespaceTokenizer);
    const chunks = chunker.chunk(text, { maxTokens: 50 });

    for (const chunk of chunks) {
      expect(text.slice(chunk.start, chunk.end)).toBe(chunk.content);
    }
  });
});
