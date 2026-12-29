import { describe, expect, it } from "vitest";
import { chunkByStrategy } from "../document/transformers";
import { detectFormat } from "../utils/format-detector";

describe("detectFormat", () => {
  it.each(["paul", "saul", "p", "p/foo", "profile-card"])(
    "detects Markdown containing <%s@example.com>",
    (name) => {
      expect(detectFormat(`# Contact\n\nEmail <${name}@example.com>`)).toBe("markdown");
    },
  );

  it.each(["<p>", '<p class="intro">', "<p/>", "<pre>", "<header>", "<link>", '<path d="M0 0"/>'])(
    "recognizes the HTML tag %s",
    (tag) => {
      expect(detectFormat(tag)).toBe("html");
    },
  );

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
});

describe("chunkByStrategy auto", () => {
  it("still routes custom elements with a recognized prefix to the HTML chunker", () => {
    const chunks = chunkByStrategy("auto", "<profile-card>Hello &amp; goodbye</profile-card>");
    expect(chunks.map((chunk) => chunk.content).join("\n")).toBe("Hello & goodbye");
  });

  it.each(["<paul@example.com>", "<p/foo@example.com>"])(
    "preserves Markdown email autolink %s",
    (link) => {
      const chunks = chunkByStrategy("auto", `# Contact\n\nEmail ${link}`);
      expect(chunks.map((chunk) => chunk.content).join("\n")).toContain(link);
    },
  );

  it("routes a top-level JSON array to the JSON chunker", () => {
    const chunks = chunkByStrategy("auto", '[{"name":"alice"},{"name":"bob"}]');
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[0]?.metadata?.fields).toBe(2);
    expect(chunks.map((chunk) => chunk.content).join("\n")).toContain("0.name: alice");
  });
});
