/**
 * Lightweight format detector for auto strategy selection.
 * Returns one of: markdown, html, json, latex, code, table, text.
 */
export type DetectedFormat = "markdown" | "html" | "json" | "latex" | "code" | "table" | "text";

const htmlTagStart = /<(html|body|head|div|span|p|h[1-6]|section|article|main|nav|table|ul|ol|li)/i;
const markdownSignals = [/^#{1,6}\s+/m, /^(\*|-|\+|\d+\.)\s+/m, /^>\s/m, /\[.+?\]\(.+?\)/m];

function detectMarkup(text: string): "html" | "latex" | undefined {
  // If the first candidate has no closing bracket, no later candidate can have one.
  const tag = htmlTagStart.exec(text);
  if (/<!doctype html>/i.test(text) || (tag && text.includes(">", tag.index))) {
    return "html";
  }

  // LaTeX markers
  if (/\\(section|subsection|subsubsection|begin\{document\})/.test(text)) {
    return "latex";
  }
  return undefined;
}

function withoutFencedExamples(text: string): string {
  // CodeChunker pairs literal triples. Keep the original format checks if an
  // inline marker or a longer fence would change how it pairs the delimiters.
  if (text.includes("````")) return text;
  const parts = text.split("```");
  if (parts.length % 2 === 0) return text;

  // Odd parts are code. Both fences must start a line, and only whitespace
  // may follow the closing fence on its line.
  for (let i = 1; i < parts.length; i += 2) {
    if (
      !/(?:^|[\r\n])[ \t]*$/.test(parts[i - 1]) ||
      !/[\r\n][ \t]*$/.test(parts[i]) ||
      !/^[ \t]*(?:[\r\n]|$)/.test(parts[i + 1])
    ) {
      return text;
    }
    parts[i] = " ";
  }
  return parts.join("");
}

export function detectFormat(input: string): DetectedFormat {
  const text = input.trim();
  if (!text) return "text";

  // JSON: quick check + parse
  if (
    (text.startsWith("{") && text.endsWith("}")) ||
    (text.startsWith("[") && text.endsWith("]"))
  ) {
    try {
      JSON.parse(text);
      return "json";
    } catch {
      // fall through
    }
  }

  const hasFence = text.includes("```");
  let markup = detectMarkup(text);
  if (markup && hasFence) {
    markup = detectMarkup(withoutFencedExamples(text));
  }
  if (markup) return markup;

  // Code fence
  if (hasFence) {
    return "code";
  }

  // Table pipe syntax
  if (/\n\|.+\|\n/.test(text) && /\|\s*-{2,}\s*\|/.test(text)) {
    return "table";
  }

  // Markdown-ish signals
  if (markdownSignals.some((re) => re.test(text))) {
    return "markdown";
  }

  return "text";
}
