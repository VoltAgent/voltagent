import { describe, expect, it } from "vitest";
import {
  createTikTokenizer,
  defaultTokenizer,
  sliceByTokenRange,
  tokenizeWithPositions,
} from "./tokenizer";

describe("Tokenizer utils", () => {
  it("tokenizes with positions and slices by range", () => {
    const text = "hello world";
    const tokens = tokenizeWithPositions(text);
    expect(tokens[0]).toMatchObject({ value: "hello", start: 0 });
    expect(tokens[1]).toMatchObject({ value: "world" });
    const slice = sliceByTokenRange(text, tokens, 0, 1);
    expect(slice).toBe("hello world");
  });
});

describe("createTikTokenizer", () => {
  it("creates tokenizer with tiktoken encoding", () => {
    const tokenizer = createTikTokenizer();
    expect(tokenizer.countTokens("hello")).toBeGreaterThan(0);
  });

  it("maps normalized lone-surrogate bytes across the original source", () => {
    const source = "hello\uD800 world";
    const tokens = defaultTokenizer.tokenize(source);

    expect(
      tokens.map(({ start, end }) => source.slice(start, end)).join(""),
    ).toBe(source);
    expect(
      tokens.every(
        ({ start, end }, index) =>
          start <= end &&
          end <= source.length &&
          (index === 0 || start >= (tokens[index - 1]?.end ?? 0)) &&
          !(/[\uD800-\uDBFF]/.test(source[start - 1] ?? "") &&
            /[\uDC00-\uDFFF]/.test(source[start] ?? "")) &&
          !(/[\uD800-\uDBFF]/.test(source[end - 1] ?? "") &&
            /[\uDC00-\uDFFF]/.test(source[end] ?? "")),
      ),
    ).toBe(true);
  });

  it("maps emoji and CJK token boundaries back to the source", () => {
    const fixtures = [
      {
        source: "🚀hello world",
        tokenCount: 5,
        boundaries: [
          [0, 0],
          [0, 0],
          [0, 2],
          [2, 7],
          [7, 13],
        ],
      },
      {
        source: "汉hello world",
        tokenCount: 4,
        boundaries: [
          [0, 0],
          [0, 1],
          [1, 6],
          [6, 12],
        ],
      },
    ];

    for (const { source, tokenCount, boundaries } of fixtures) {
      const tokens = defaultTokenizer.tokenize(source);
      expect(tokens).toHaveLength(tokenCount);
      expect(defaultTokenizer.countTokens(source)).toBe(tokenCount);
      expect(tokens.map(({ start, end }) => [start, end])).toEqual(boundaries);
      expect(
        tokens.map(({ start, end }) => source.slice(start, end)).join(""),
      ).toBe(source);
      expect(
        tokens.every(
          ({ start, end }) =>
            !(/[\uD800-\uDBFF]/.test(source[start - 1] ?? "") &&
              /[\uDC00-\uDFFF]/.test(source[start] ?? "")) &&
            !(/[\uD800-\uDBFF]/.test(source[end - 1] ?? "") &&
              /[\uDC00-\uDFFF]/.test(source[end] ?? "")),
        ),
      ).toBe(true);
    }
  });
});
