import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { Agent } from "../../agent/agent";
import { createTool } from "../../tool";
import { createToolResultEvictor } from "./index";

describe("createToolResultEvictor", () => {
  const agent = { name: "test" } as unknown as Agent;
  const evict = createToolResultEvictor({
    agent,
    backend: () => ({}) as any,
    tokenLimit: 1000,
  });
  const base = {
    name: "danger",
    description: "dangerous tool",
    parameters: z.object({ value: z.string() }),
    execute: async () => "ok",
  };

  it.each([true, false])("preserves needsApproval=%s", (needsApproval) => {
    const wrapped = evict(createTool({ ...base, needsApproval }));
    expect(wrapped.needsApproval).toBe(needsApproval);
  });

  it("preserves needsApproval predicate, hooks and mcp metadata", () => {
    const needsApproval = async () => true;
    const hooks = { onStart: async () => {} };
    const mcp = { annotations: { destructiveHint: true } };
    const wrapped = evict(createTool({ ...base, needsApproval, hooks, mcp }));
    expect(wrapped.needsApproval).toBe(needsApproval);
    expect(wrapped.hooks).toBe(hooks);
    expect(wrapped.mcp).toBe(mcp);
  });
});
