import { readFile } from "node:fs/promises";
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

  it("does not repeat the call when a legacy result includes its input", () => {
    const input = { path: import.meta.url };
    const call = { toolName: "basename", toolCallId: randomUUID(), input };
    const summary = formatMessageForSummary({
      id: randomUUID(),
      role: "assistant",
      parts: [
        { type: "tool-call", ...call, state: "input-available" },
        { type: "tool-result", ...call, state: "output-available", output: basename(input.path) },
      ],
    });

    expect(summary.match(/tool-call basename:/g)).toHaveLength(1);
    expect(summary).toContain(`tool-result basename: ${basename(input.path)}`);
  });

  it.each([{ type: "tool-read" }, { type: "dynamic-tool", toolName: "read" }] as const)(
    "includes errors from a $type part",
    async (tool) => {
      const path = new URL(`./${randomUUID()}`, import.meta.url);
      const error = await readFile(path).catch((cause: Error) => cause);
      if (!(error instanceof Error)) throw new Error("Expected a missing file");
      const errorText = error.message;
      const summary = formatMessageForSummary({
        id: randomUUID(),
        role: "assistant",
        parts: [
          { ...tool, toolCallId: randomUUID(), state: "output-error", input: { path }, errorText },
        ],
      });

      expect(summary).toContain(`tool-error read: ${errorText}`);
      expect(summary).not.toContain("tool-result");
    },
  );
});
