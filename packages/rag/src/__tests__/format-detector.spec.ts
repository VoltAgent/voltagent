import { describe, expect, it } from "vitest";
import { chunkByStrategy } from "../document/transformers";
import { detectFormat } from "../utils/format-detector";
import { whitespaceTokenizer } from "../utils/tokenizer";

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

  it("requires a closing angle bracket outside the example to detect HTML", () => {
    const text = ["<p".repeat(256), "```html", "<p>Ready</p>", "```"].join("\n");
    expect(detectFormat(text)).toBe("code");
    expect(detectFormat(`a > b ${text}`)).toBe("code");
    expect(detectFormat(`${text}\n<article>More</article>`)).toBe("html");
  });

  it("still selects code for unpaired backticks without markup", () => {
    expect(detectFormat("Intro ``` text")).toBe("code");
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
  it("keeps the first line of code after an inline opener", () => {
    const text = "Example: ```sql SELECT name\nFROM authors\n```";
    const code = chunkByStrategy("auto", text).find((chunk) => chunk.metadata?.type === "code");
    expect(code?.metadata?.language).toBe("sql");
    expect(code?.content).toBe(" SELECT name\nFROM authors\n");
  });

  it.each([
    ["c++", "c++"],
    ['html title="index.html"', "html"],
    ["  shell-session prompt", "shell-session"],
  ])("keeps the fence info %s out of the code body", (info, language) => {
    const text = ["Intro", `\`\`\`${info}`, "<p>Ready</p>", "```"].join("\n");
    const code = chunkByStrategy("auto", text).find((chunk) => chunk.metadata?.type === "code");
    expect(code?.metadata?.language).toBe(language);
    expect(code?.content).toBe("\n<p>Ready</p>\n");
    expect(text.slice(code?.start, code?.end)).toBe(code?.content);
  });

  it.each(["\n", "\r\n", "\r"])("rebases split code tokens with %j line endings", (newline) => {
    const text = ["Intro", "```tex", "\\begin{document}", "x", "```"].join(newline);
    const blocks = chunkByStrategy("auto", text, {
      maxTokens: 1,
      tokenizer: whitespaceTokenizer,
    }).filter((chunk) => chunk.metadata?.type === "code");
    expect(blocks.map((chunk) => chunk.content)).toEqual(["\\begin{document}", "x"]);
    for (const [index, block] of blocks.entries()) {
      expect(text.slice(block.start, block.end)).toBe(block.content);
      expect(block.metadata?.position).toEqual({
        start: { line: index + 3, column: 1 },
        end: { line: index + 3, column: block.content.length + 1 },
      });
    }
  });

  it("keeps split ranges inside the fence when the tokenizer splits an emoji", () => {
    const text = "Intro\n```html\n<p>🚀 Ready</p>\n```";
    const blocks = chunkByStrategy("auto", text, { maxTokens: 3 }).filter(
      (chunk) => chunk.metadata?.type === "code",
    );
    const positionAt = (offset: number) => {
      const prefix = text.slice(0, offset);
      return { line: prefix.split("\n").length, column: offset - prefix.lastIndexOf("\n") };
    };

    expect(blocks.length).toBeGreaterThan(2);
    let start = text.indexOf("\n<p>");
    for (const block of blocks) {
      const end = start + block.content.length;
      expect([block.start, block.end]).toEqual([start, end]);
      expect(text.slice(block.start, block.end)).toBe(block.content);
      expect(block.metadata?.position).toEqual({ start: positionAt(start), end: positionAt(end) });
      start = end;
    }
    expect(blocks.at(-1)?.end).toBe(text.lastIndexOf("```"));
    expect(blocks.at(-1)?.metadata?.position).toMatchObject({ end: { line: 4, column: 1 } });
  });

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
