import { describe, expect, it } from "vitest";
import { chunkByStrategy } from "../document/transformers";
import { detectFormat } from "../utils/format-detector";

describe("detectFormat", () => {
  it("detects a top-level JSON array", () => {
    expect(detectFormat('[{"id":1},{"id":2}]')).toBe("json");
  });

  it("detects a top-level JSON object", () => {
    expect(detectFormat('{"id":1}')).toBe("json");
  });

  it("falls through when the brackets do not parse as JSON", () => {
    expect(detectFormat("[unclosed]")).toBe("text");
    expect(detectFormat("{not json")).toBe("text");
  });

  it("ignores doctypes and tags inside fenced examples", () => {
    const example = "```html\r\n<!DOCTYPE html>\r\n<div>Ready</div>\r\n```";
    expect(detectFormat(example)).toBe("code");
  });

  it("still recognizes HTML and LaTeX between code blocks", () => {
    const example = "```html\n<p>Example</p>\n```";
    expect(detectFormat(`${example}\n\\section{Examples}\n${example}`)).toBe("latex");
    expect(detectFormat(`${example}\n<p>Outside</p>\n${example}`)).toBe("html");
  });

  it("keeps JSON precedence when a string field contains a code block", () => {
    expect(detectFormat('{"example":"```html\\n<div>Ready</div>\\n```"}')).toBe("json");
  });

  it("does not hide markup between literal backticks in HTML comments", () => {
    const page = "<!-- ``` -->\n<article>Ready</article>\n<!-- ``` -->";
    expect(detectFormat(page)).toBe("html");
  });

  it("avoids mispairing an inline marker with the start of an example", () => {
    const text = "The marker ``` opens a block.\n```html\n<p>Ready</p>\n```";
    expect(detectFormat(text)).toBe("html");
  });

  it("keeps the existing format choice for longer fences that CodeChunker cannot pair", () => {
    expect(detectFormat("````html\n<p>Ready</p>\n````")).toBe("html");
    const nested = "````md\n```html\n<p>Ready</p>\n```\n````";
    expect(detectFormat(nested)).toBe("html");
  });
});

describe("chunkByStrategy auto", () => {
  it("routes a top-level JSON array to the JSON chunker", () => {
    const chunks = chunkByStrategy("auto", '[{"name":"alice"},{"name":"bob"}]');
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[0]?.metadata?.fields).toBe(2);
    expect(chunks.map((chunk) => chunk.content).join("\n")).toContain("0.name: alice");
  });

  it("preserves markup and LaTeX in separate code blocks alongside prose", () => {
    const response = 'return c.html("<h1>Ready</h1>");';
    const section = "\\section{Ready}";
    const text = [
      "Serve the heading.",
      "```ts",
      response,
      "```",
      "Typeset it.",
      "```tex",
      section,
      "```",
    ].join("\r\n");

    const chunks = chunkByStrategy("auto", text);

    expect(chunks.map((chunk) => chunk.content.trim())).toEqual([
      "Serve the heading.",
      response,
      "Typeset it.",
      section,
    ]);

    const blocks = chunks.filter((chunk) => chunk.metadata?.sourceType === "code");
    expect(blocks.map((block) => block.metadata?.language)).toEqual(["ts", "tex"]);
    for (const block of blocks) {
      expect(text.slice(block.start, block.end)).toBe(block.content);
    }
  });
});
