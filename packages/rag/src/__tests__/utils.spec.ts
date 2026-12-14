import { describe, expect, it } from "vitest";
import { splitIntoParagraphs, splitIntoSentences } from "../utils/text";
import { createTikTokenizer, defaultTokenizer, sliceByTokenRange, tokenizeWithPositions } from "../utils/tokenizer";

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

describe("Text utils", () => {
  it("splits into sentences with fallback for no punctuation", () => {
    const sentences = splitIntoSentences("No punctuation sentence");
    expect(sentences.length).toBe(1);
    expect(sentences[0]?.text).toContain("No punctuation");
  });

  it("splits into paragraphs by blank lines", () => {
    const paragraphs = splitIntoParagraphs("Para1\n\nPara2");
    expect(paragraphs.length).toBe(2);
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
    for (const source of ["🚀hello world", "汉hello world"]) {
      const tokens = defaultTokenizer.tokenize(source);
      expect(
        tokens.map(({ start, end }) => source.slice(start, end)).join(""),
      ).toBe(source);
    }
  });
});
