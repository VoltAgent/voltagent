import { describe, expect, it } from "vitest";
import { buildCommandLine, escapeShellArg, nextDelay, normalizeEnv, truncateOutput } from "./utils";

describe("escapeShellArg", () => {
  it("leaves safe arguments alone and single-quotes the rest", () => {
    expect(escapeShellArg("")).toBe("''");
    expect(escapeShellArg("src/index.ts")).toBe("src/index.ts");
    expect(escapeShellArg("a b")).toBe("'a b'");
    expect(escapeShellArg("it's")).toBe("'it'\\''s'");
    expect(escapeShellArg("$(rm -rf /)")).toBe("'$(rm -rf /)'");
  });
});

describe("buildCommandLine", () => {
  it("joins the escaped command and arguments", () => {
    expect(buildCommandLine("ls")).toBe("ls");
    expect(buildCommandLine("grep", ["-r", "a|b", "."])).toBe("grep -r 'a|b' .");
  });
});

describe("normalizeEnv", () => {
  it("drops nullish values and stringifies the rest", () => {
    expect(normalizeEnv()).toEqual({});
    expect(
      normalizeEnv({ A: "1", B: undefined, C: null, D: 2 } as unknown as Record<string, string>),
    ).toEqual({ A: "1", D: "2" });
  });
});

describe("truncateOutput", () => {
  it("keeps output that fits", () => {
    expect(truncateOutput("", 10)).toEqual({ content: "", truncated: false });
    expect(truncateOutput("abc", 3)).toEqual({ content: "abc", truncated: false });
  });

  it("cuts on a codepoint boundary", () => {
    expect(truncateOutput("aé", 2)).toEqual({ content: "a", truncated: true });
    expect(truncateOutput("€uro", 2)).toEqual({ content: "", truncated: true });
    expect(truncateOutput("abc", 0)).toEqual({ content: "", truncated: true });
  });

  it("rounds a fractional limit down", () => {
    expect(truncateOutput("aéz", 2.5)).toEqual({ content: "a", truncated: true });
  });
});

describe("nextDelay", () => {
  it("doubles up to the cap", () => {
    expect(nextDelay(250, 2000)).toBe(500);
    expect(nextDelay(1500, 2000)).toBe(2000);
  });
});
