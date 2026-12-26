import { basename } from "node:path";
import { describe, expect, it } from "vitest";
import { randomUUID } from "../utils/id";
import { formatMessageForSummary } from "./apply-summarization";

describe("formatMessageForSummary", () => {
  it.each([{ type: "tool-basename" }, { type: "dynamic-tool", toolName: "basename" }] as const)(
    "keeps the call and result of a $type part",
    (tool) => {
      const input = { path: import.meta.url };
      const output = basename(input.path);
      const summary = formatMessageForSummary({
        id: randomUUID(),
        role: "assistant",
        parts: [{ ...tool, toolCallId: randomUUID(), state: "output-available", input, output }],
      });

      expect(summary).toContain("tool-call basename:");
      expect(summary).toContain(input.path);
      expect(summary).toContain(`tool-result basename: ${output}`);
    },
  );
});
