import { describe, expect, it, vi } from "vitest";
import {
  OutputCollector,
  buildCommandLine,
  completeLength,
  drain,
  escapeShellArg,
  normalizeEnv,
} from "./utils";

const bytes = (value: string) => new TextEncoder().encode(value);

describe("escapeShellArg", () => {
  it("leaves safe words alone and quotes the rest", () => {
    expect(escapeShellArg("ls")).toBe("ls");
    expect(escapeShellArg("/tmp/a-b_c.txt")).toBe("/tmp/a-b_c.txt");
    expect(escapeShellArg("")).toBe("''");
    expect(escapeShellArg("a b")).toBe("'a b'");
    expect(escapeShellArg("it's")).toBe("'it'\\''s'");
    expect(escapeShellArg("$HOME")).toBe("'$HOME'");
  });
});

describe("buildCommandLine", () => {
  it("quotes the program and every argument", () => {
    expect(buildCommandLine("echo")).toBe("echo");
    expect(buildCommandLine("sh", ["-c", "echo hi | wc -c"])).toBe("sh -c 'echo hi | wc -c'");
    expect(buildCommandLine("my prog", [])).toBe("'my prog'");
  });
});

describe("normalizeEnv", () => {
  it("drops nullish values and stringifies the rest", () => {
    expect(normalizeEnv()).toEqual({});
    expect(
      normalizeEnv({
        A: "1",
        B: undefined,
        C: null as unknown as string,
        D: 2 as unknown as string,
      }),
    ).toEqual({ A: "1", D: "2" });
  });
});

describe("OutputCollector", () => {
  it("keeps everything under the limit and forwards decoded chunks", () => {
    const listener = vi.fn();
    const collector = new OutputCollector(100, listener);
    collector.push(bytes("hello "));
    collector.push(new Uint8Array());
    collector.push(bytes("world"));
    collector.end();
    expect(collector.toString()).toBe("hello world");
    expect(collector.truncated).toBe(false);
    expect(collector.received).toBe(true);
    expect(listener.mock.calls.map(([chunk]) => chunk).join("")).toBe("hello world");
  });

  it("cuts at the limit and never returns half a character", () => {
    const collector = new OutputCollector(4, undefined);
    collector.push(bytes("ab"));
    collector.push(bytes("cé"));
    collector.push(bytes("more"));
    expect(collector.truncated).toBe(true);
    expect(collector.toString()).toBe("abc");
  });

  it("keeps nothing with a zero limit but still reports output", () => {
    const listener = vi.fn();
    const collector = new OutputCollector(0, listener);
    collector.push(bytes("x"));
    expect(collector.toString()).toBe("");
    expect(collector.truncated).toBe(true);
    expect(collector.received).toBe(true);
    expect(listener).toHaveBeenCalledWith("x");
  });

  it("decodes a character split across chunks for the listener", () => {
    const listener = vi.fn();
    const collector = new OutputCollector(10, listener);
    const euro = bytes("€");
    collector.push(euro.subarray(0, 1));
    collector.push(euro.subarray(1));
    collector.end();
    collector.end();
    expect(listener.mock.calls.map(([chunk]) => chunk).join("")).toBe("€");
  });

  it("ignores a listener that throws", () => {
    const collector = new OutputCollector(10, () => {
      throw new Error("ui gone");
    });
    collector.push(bytes("ok"));
    expect(collector.toString()).toBe("ok");
  });

  it("reports nothing received before any byte", () => {
    const collector = new OutputCollector(10);
    expect(collector.received).toBe(false);
    expect(collector.toString()).toBe("");
  });
});

describe("completeLength", () => {
  it("drops only a character cut off at the end", () => {
    const euro = bytes("a€");
    expect(completeLength(euro)).toBe(4);
    expect(completeLength(euro.subarray(0, 3))).toBe(1);
    expect(completeLength(euro.subarray(0, 2))).toBe(1);
    expect(completeLength(bytes("😀").subarray(0, 3))).toBe(0);
    expect(completeLength(bytes("ab"))).toBe(2);
    expect(completeLength(new Uint8Array([0x80, 0x80]))).toBe(2);
    expect(completeLength(new Uint8Array())).toBe(0);
  });
});

describe("drain", () => {
  it("reads every chunk and stops quietly on a stream error", async () => {
    async function* source() {
      yield bytes("a");
      yield bytes("b");
      throw new Error("stream broke");
    }
    const collector = new OutputCollector(10);
    await drain(source(), collector);
    expect(collector.toString()).toBe("ab");
  });
});
