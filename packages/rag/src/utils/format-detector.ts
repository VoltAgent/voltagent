/**
 * Lightweight format detector for auto strategy selection.
 * Returns one of: markdown, html, json, latex, code, table, text.
 */
export type DetectedFormat = "markdown" | "html" | "json" | "latex" | "code" | "table" | "text";

const htmlTag =
  /<(html|body|header|head|div|span|pre|picture|p|h[1-6]|section|article|main|nav|table|ul|ol|li)(?=[\s/>])[^>]*>/i;
// Markdown email autolinks (e.g. <paul@example.com>) are not HTML tags,
// even when the address starts with a tag name such as "p".
const emailAutolink = /<[^\s<>@]+@[^\s<>@]+>/g;
// Non-global twin for .test(): a global regex would carry lastIndex
// between calls and intermittently miss.
const emailAutolinkSignal = /<[^\s<>@]+@[^\s<>@]+>/;
const markdownSignals = [
  /^#{1,6}\s+/m,
  /^(\*|-|\+|\d+\.)\s+/m,
  /^>\s/m,
  /```[\s\S]*?```/m,
  /\[.+?\]\(.+?\)/m,
  // An email autolink is Markdown syntax, so a document whose only
  // Markdown signal is an autolink is still Markdown, not plain text.
  // This runs after the HTML check, so real tags still win.
  emailAutolinkSignal,
];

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

  // HTML: doctype or tag presence (ignoring email autolinks)
  if (/<!doctype html>/i.test(text) || htmlTag.test(text.replace(emailAutolink, ""))) {
    return "html";
  }

  // LaTeX markers
  if (/\\(section|subsection|subsubsection|begin\{document\})/.test(text)) {
    return "latex";
  }

  // Code fence
  if (/```/.test(text)) {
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
