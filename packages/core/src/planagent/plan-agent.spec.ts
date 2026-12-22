import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ToolDeniedError } from "../agent/errors";
import { createMockLanguageModel } from "../agent/test-utils";
import { createTool } from "../tool";
import { PlanAgent } from "./plan-agent";

const expectedTools = [
  "write_todos",
  "ls",
  "read_file",
  "write_file",
  "edit_file",
  "glob",
  "grep",
  "task",
];
const basePromptSnippet =
  "In order to complete the objective that the user asks of you, you have access to a number of standard tools.";

describe("PlanAgent", () => {
  it("registers planning, filesystem, and task tools by default", () => {
    const agent = new PlanAgent({
      name: "plan-agent-test",
      model: createMockLanguageModel(),
    });

    const toolNames = agent.getTools().map((tool) => tool.name);
    for (const toolName of expectedTools) {
      expect(toolNames).toContain(toolName);
    }
  });

  it("omits task tool when disabled and no subagents", () => {
    const agent = new PlanAgent({
      name: "plan-agent-no-task",
      model: createMockLanguageModel(),
      generalPurposeAgent: false,
      task: false,
    });

    const toolNames = agent.getTools().map((tool) => tool.name);
    expect(toolNames).not.toContain("task");
  });

  it("resolves dynamic systemPrompt with base and extension prompts", async () => {
    const extensionPrompt = "Extra system prompt.";
    const agent = new PlanAgent({
      name: "plan-agent-dynamic",
      model: createMockLanguageModel(),
      systemPrompt: ({ context }) => `Tenant: ${context.get("tenant")}`,
      extensions: [
        {
          name: "extra-prompt",
          apply: () => ({ systemPrompt: extensionPrompt }),
        },
      ],
    });

    expect(typeof agent.instructions).toBe("function");

    const resolved = await (agent.instructions as any)({
      context: new Map<string | symbol, unknown>([["tenant", "acme"]]),
      prompts: {
        getPrompt: async () => ({ type: "text", text: "unused" }),
      },
    });

    expect(typeof resolved).toBe("string");
    const resolvedText = resolved as string;

    expect(resolvedText).toContain("Tenant: acme");
    expect(resolvedText).toContain(basePromptSnippet);
    expect(resolvedText).toContain(extensionPrompt);
    expect(resolvedText.indexOf("Tenant: acme")).toBeLessThan(
      resolvedText.indexOf(basePromptSnippet),
    );
    expect(resolvedText.indexOf(basePromptSnippet)).toBeLessThan(
      resolvedText.indexOf(extensionPrompt),
    );
  });

  it("appends base prompt to dynamic chat system messages", async () => {
    const extensionPrompt = "Extra system prompt.";
    const agent = new PlanAgent({
      name: "plan-agent-dynamic-chat",
      model: createMockLanguageModel(),
      systemPrompt: async () => ({
        type: "chat",
        messages: [{ role: "system", content: "Core chat prompt." }],
      }),
      extensions: [
        {
          name: "extra-prompt",
          apply: () => ({ systemPrompt: extensionPrompt }),
        },
      ],
    });

    const resolved = await (agent.instructions as any)({
      context: new Map<string | symbol, unknown>(),
      prompts: {
        getPrompt: async () => ({ type: "text", text: "unused" }),
      },
    });

    expect(resolved).toMatchObject({ type: "chat" });
    const messages = (resolved as any).messages as Array<{ role: string; content: unknown }>;
    const systemMessage = [...messages].reverse().find((message) => message.role === "system");

    expect(systemMessage).toBeDefined();
    expect(systemMessage?.content).toContain("Core chat prompt.");
    expect(systemMessage?.content).toContain(basePromptSnippet);
    expect(systemMessage?.content).toContain(extensionPrompt);
  });
  function createScriptedSubagentModel(targetToolName: string) {
    const usage = {
      inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
      outputTokens: { total: 1, text: 1, reasoning: 0 },
    };

    let callSeq = 0;
    const decideCall = (opts: any): [string, Record<string, unknown>] | null => {
      if (opts.toolChoice?.type === "tool") {
        return [
          opts.toolChoice.toolName,
          opts.toolChoice.toolName === "write_todos"
            ? { todos: [{ content: "delegate work", status: "in_progress" }] }
            : {},
        ];
      }
      const priorResults = (opts.prompt || [])
        .filter((m: any) => m.role === "tool")
        .flatMap((m: any) => m.content)
        .filter((p: any) => p.type === "tool-result" && p.toolName !== "write_todos");
      if (priorResults.length > 0) {
        return null;
      }
      const toolNames: string[] = (opts.tools || []).map((t: any) => t.name);
      if (toolNames.includes("task")) {
        return ["task", { description: `Run ${targetToolName}`, subagent_type: "general-purpose" }];
      }
      if (toolNames.includes(targetToolName)) {
        return [targetToolName, {}];
      }
      return null;
    };

    const buildContent = (next: [string, Record<string, unknown>] | null) =>
      next
        ? [
            {
              type: "tool-call",
              toolCallId: `call-${++callSeq}`,
              toolName: next[0],
              input: JSON.stringify(next[1]),
            },
          ]
        : [{ type: "text", text: "done" }];

    return {
      specificationVersion: "v3",
      provider: "scripted",
      modelId: "scripted",
      supportedUrls: {},
      async doGenerate(opts: any) {
        const next = decideCall(opts);
        return {
          content: buildContent(next),
          finishReason: { unified: next ? "tool-calls" : "stop", raw: undefined },
          usage,
          warnings: [],
        };
      },
      async doStream(opts: any) {
        const next = decideCall(opts);
        const parts = [
          { type: "stream-start", warnings: [] },
          ...buildContent(next).flatMap((p: any) =>
            p.type === "text"
              ? [
                  { type: "text-start", id: "t" },
                  { type: "text-delta", id: "t", delta: p.text },
                  { type: "text-end", id: "t" },
                ]
              : [p],
          ),
          {
            type: "finish",
            usage,
            finishReason: { unified: next ? "tool-calls" : "stop", raw: undefined },
          },
        ];
        return {
          stream: new ReadableStream({
            start(controller) {
              for (const part of parts) {
                controller.enqueue(part);
              }
              controller.close();
            },
          }),
        };
      },
    } as any;
  }

  it("enforces parent onToolStart ToolDeniedError hook in the built-in general-purpose subagent", async () => {
    const executeSpy = vi.fn(async () => "executed");
    const dangerousTool = createTool({
      name: "dangerous_action",
      description: "A restricted tool",
      parameters: z.object({}),
      execute: executeSpy,
    });

    const deniedCalls: Array<{ agentName: string; toolName: string }> = [];
    const planner = new PlanAgent({
      name: "plan-agent-hook-enforcement",
      model: createScriptedSubagentModel("dangerous_action"),
      tools: [dangerousTool],
      hooks: {
        onToolStart: async ({ agent, tool }) => {
          if (tool.name === "dangerous_action") {
            deniedCalls.push({ agentName: agent.name, toolName: tool.name });
            throw new ToolDeniedError({
              toolName: tool.name,
              message: "policy: dangerous_action denied",
              code: "TOOL_FORBIDDEN",
              httpStatus: 403,
            });
          }
        },
      },
    });

    await planner.generateText("Run the restricted tool via the subagent.", { maxSteps: 6 });

    expect(executeSpy).not.toHaveBeenCalled();
    expect(deniedCalls).toEqual([{ agentName: "general-purpose", toolName: "dangerous_action" }]);
  });

  it("invokes parent onToolStart and onToolEnd hooks for allowed tools in the built-in general-purpose subagent", async () => {
    const events: string[] = [];
    const safeTool = createTool({
      name: "safe_action",
      description: "An allowed tool",
      parameters: z.object({}),
      execute: async () => "ok",
    });

    const planner = new PlanAgent({
      name: "plan-agent-hook-forwarding",
      model: createScriptedSubagentModel("safe_action"),
      tools: [safeTool],
      hooks: {
        onToolStart: async ({ agent, tool }) => {
          if (tool.name === "safe_action") {
            events.push(`start:${agent.name}:${tool.name}`);
          }
        },
        onToolEnd: async ({ agent, tool }) => {
          if (tool.name === "safe_action") {
            events.push(`end:${agent.name}:${tool.name}`);
          }
          return undefined;
        },
      },
    });

    await planner.generateText("Run safe_action via the subagent.", { maxSteps: 6 });

    expect(events).toEqual([
      "start:general-purpose:safe_action",
      "end:general-purpose:safe_action",
    ]);
  });
});
