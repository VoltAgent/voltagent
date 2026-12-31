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

  it("does not treat a Markdown email autolink as an HTML tag", () => {
    expect(detectFormat("# Contact\n\nEmail <paul@example.com>")).toBe("markdown");
    expect(detectFormat("# Contact\n\nEmail <saul@example.com>")).toBe("markdown");
    expect(detectFormat("# Contact\n\nEmail <divya@example.com>")).toBe("markdown");
    expect(detectFormat("# Contact\n\nEmail <liam@example.com>")).toBe("markdown");
  });

  it("detects a lone Markdown email autolink as markdown", () => {
    expect(detectFormat("<paul@example.com>")).toBe("markdown");
    expect(detectFormat("Email <paul@example.com>")).toBe("markdown");
  });

  it("still detects pre, header and picture fragments as HTML", () => {
    expect(detectFormat("<pre>const x = 1;</pre>")).toBe("html");
    expect(detectFormat("<header>Site title</header>")).toBe("html");
    expect(detectFormat('<picture><img src="cat.jpg" alt="Cat"></picture>')).toBe("html");
  });

  it("still detects real HTML paragraph tags", () => {
    expect(detectFormat("<p>Email paul@example.com</p>")).toBe("html");
    expect(detectFormat('<p class="contact">Email <paul@example.com></p>')).toBe("html");
  });
});

describe("chunkByStrategy auto", () => {
  it("routes a top-level JSON array to the JSON chunker", () => {
    const chunks = chunkByStrategy("auto", '[{"name":"alice"},{"name":"bob"}]');
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[0]?.metadata?.fields).toBe(2);
    expect(chunks.map((chunk) => chunk.content).join("\n")).toContain("0.name: alice");
  });

  it("keeps a Markdown email autolink in auto chunks", () => {
    const chunks = chunkByStrategy("auto", "# Contact\n\nEmail <paul@example.com>");
    expect(chunks.map((chunk) => chunk.content).join("\n")).toContain("paul@example.com");
  });
});
