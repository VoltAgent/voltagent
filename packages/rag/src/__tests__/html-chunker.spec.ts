import { describe, expect, it } from "vitest";
import { HtmlChunker } from "../chunkers/html-chunker";
import { whitespaceTokenizer } from "../utils/tokenizer";

describe("HtmlChunker", () => {
  it.each([
    ["&amp;lt;tag&amp;gt;", "&lt;tag&gt;"],
    ["&amp;quot;text&amp;quot;", "&quot;text&quot;"],
    ["&amp;#65;", "&#65;"],
    ["&amp;#x41;", "&#x41;"],
    ["&#38;lt;", "&lt;"],
    ["&#38;#65;", "&#65;"],
    ["&#38;#x41;", "&#x41;"],
    ["&#x26;amp;", "&amp;"],
    [
      "Tom&nbsp;&amp;&nbsp;Jerry &lt;x&gt; &quot;yes&quot; &#39; &#65; &#x41;",
      'Tom & Jerry <x> "yes" \' A A',
    ],
  ])("decodes %s only once", (source, expected) => {
    const chunker = new HtmlChunker(whitespaceTokenizer);
    const chunks = chunker.chunk(`<p>Before ${source} after</p>`, { maxTokens: 100 });

    expect(chunks.map((chunk) => chunk.content)).toEqual([`Before ${expected} after`]);
  });

  it("strips tags and chunks text content", () => {
    const html = "<div><h1>Heading</h1><p>First para.</p><p>Second para.</p></div>";
    const chunker = new HtmlChunker();
    const chunks = chunker.chunk(html, { maxTokens: 5 });
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[0]?.content).toContain("Heading");
    expect(chunks.some((c) => c.content.includes("Second"))).toBe(true);
  });

  it("decodes entities and removes scripts/styles", () => {
    const html = "<style>.x{}</style><script>alert(1)</script><p>Tom &amp; Jerry</p>";
    const chunker = new HtmlChunker();
    const chunks = chunker.chunk(html, { maxTokens: 5 });
    expect(chunks[0]?.content).toContain("Tom & Jerry");
    expect(chunks.every((c) => !c.content.includes("alert(1)"))).toBe(true);
  });
});
