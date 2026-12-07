import type { ServerProviderDeps, WorkflowStateEntry } from "@voltagent/core";
import {
  Agent,
  InMemoryStorageAdapter,
  MemoryV2,
  WorkflowRegistry,
  createTool,
  createWorkflowChain,
} from "@voltagent/core";
import type { Logger } from "@voltagent/internal";
import { MockLanguageModelV3 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import type { ErrorResponse } from "../types/responses";
import { isErrorResponse } from "../types/responses";
import {
  handleAttachWorkflowStream,
  handleCancelWorkflow,
  handleResumeWorkflow,
  handleStreamWorkflow,
  handleSuspendWorkflow,
} from "./workflow.handlers";

type ParsedSSEEvent = {
  id?: string;
  data: Record<string, unknown>;
};

function createLogger(): Logger {
  return {
    trace: vi.fn(),
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    fatal: vi.fn(),
    child: vi.fn().mockReturnThis(),
    level: "info",
    silent: vi.fn(),
  } as unknown as Logger;
}

function createSuspendController() {
  return {
    signal: new AbortController().signal,
    suspend: vi.fn(),
    cancel: vi.fn(),
    isSuspended: vi.fn().mockReturnValue(false),
    isCancelled: vi.fn().mockReturnValue(false),
    getReason: vi.fn(),
    getCancelReason: vi.fn(),
  };
}

function createDeps(options?: {
  workflowExists?: boolean;
  workflowState?: WorkflowStateEntry | null;
  streamFactory?: () => any;
}): {
  deps: ServerProviderDeps;
  getWorkflowState: ReturnType<typeof vi.fn>;
} {
  const getWorkflowState = vi.fn().mockResolvedValue(options?.workflowState ?? null);
  const stream = options?.streamFactory ? options.streamFactory : vi.fn();

  const workflow = {
    createSuspendController: vi.fn().mockImplementation(createSuspendController),
    stream,
    memory: {
      getWorkflowState,
      queryWorkflowRuns: vi.fn().mockResolvedValue([]),
    },
  };

  const deps = {
    agentRegistry: {} as any,
    workflowRegistry: {
      getWorkflow: vi.fn((id: string) => {
        if (options?.workflowExists === false || id !== "wf-1") {
          return undefined;
        }

        return { workflow };
      }),
      getWorkflowsForApi: vi.fn(),
      getWorkflowDetailForApi: vi.fn(),
      getWorkflowCount: vi.fn(),
      getAllWorkflowIds: vi.fn().mockReturnValue(["wf-1"]),
      on: vi.fn(),
      off: vi.fn(),
      activeExecutions: new Map(),
      resumeSuspendedWorkflow: vi.fn(),
    },
    triggerRegistry: {} as any,
  } as unknown as ServerProviderDeps;

  return { deps, getWorkflowState };
}

async function readSSEEvent(
  reader: ReadableStreamDefaultReader<Uint8Array>,
): Promise<ParsedSSEEvent> {
  const { done, value } = await reader.read();
  expect(done).toBe(false);
  expect(value).toBeDefined();

  const chunk = new TextDecoder().decode(value);
  const lines = chunk
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0);

  const dataLines: string[] = [];
  let id: string | undefined;

  for (const line of lines) {
    if (line.startsWith("id:")) {
      id = line.slice(3).trim();
      continue;
    }

    if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }

  return {
    id,
    data: JSON.parse(dataLines.join("\n")) as Record<string, unknown>,
  };
}

function assertErrorResponse(
  value: ReadableStream | ErrorResponse,
): asserts value is ErrorResponse {
  expect(isErrorResponse(value)).toBe(true);
}

async function startBlockingWorkflowExecution(action: string) {
  const logger = createLogger();
  let releaseStream = () => {};
  const streamBlocked = new Promise<void>((resolve) => {
    releaseStream = resolve;
  });
  const executionId = `exec-${action}-1`;
  const { deps } = createDeps({
    workflowState: {
      id: executionId,
      workflowId: "wf-1",
      workflowName: "Workflow 1",
      status: "running",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    streamFactory: () => ({
      executionId,
      [Symbol.asyncIterator]: async function* () {
        yield {
          type: "workflow-start",
          executionId,
          from: "Workflow 1",
          status: "running",
          timestamp: new Date().toISOString(),
        };
        await streamBlocked;
      },
      result: Promise.resolve({ ok: true }),
      status: Promise.resolve("completed"),
      endAt: Promise.resolve(new Date("2026-01-01T00:00:00.000Z")),
    }),
  });

  const streamResponse = await handleStreamWorkflow("wf-1", { input: {} }, deps, logger);
  expect(isErrorResponse(streamResponse)).toBe(false);

  if (isErrorResponse(streamResponse)) {
    throw new Error("Expected active workflow stream");
  }

  const streamReader = streamResponse.getReader();
  await readSSEEvent(streamReader);

  const controller = deps.workflowRegistry.activeExecutions?.get(executionId) as ReturnType<
    typeof createSuspendController
  >;
  expect(controller).toBeDefined();

  return {
    controller,
    deps,
    executionId,
    logger,
    releaseStream,
    streamReader,
  };
}

describe("workflow stream attach handler", () => {
  it("returns 404 when workflow does not exist", async () => {
    const logger = createLogger();
    const { deps } = createDeps({ workflowExists: false });

    const response = await handleAttachWorkflowStream("wf-1", "exec-1", {}, deps, logger);

    assertErrorResponse(response);
    expect(response.httpStatus).toBe(404);
    expect(response.error).toContain("Workflow not found");
  });

  it("returns 409 when execution is terminal and not streamable", async () => {
    const logger = createLogger();
    const { deps } = createDeps({
      workflowState: {
        id: "exec-1",
        workflowId: "wf-1",
        workflowName: "Workflow 1",
        status: "completed",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    const response = await handleAttachWorkflowStream("wf-1", "exec-1", {}, deps, logger);

    assertErrorResponse(response);
    expect(response.httpStatus).toBe(409);
    expect(response.error).toContain("not streamable");
  });

  it("returns 409 when execution exists but has no active stream session", async () => {
    const logger = createLogger();
    const { deps } = createDeps({
      workflowState: {
        id: "exec-1",
        workflowId: "wf-1",
        workflowName: "Workflow 1",
        status: "running",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    const response = await handleAttachWorkflowStream("wf-1", "exec-1", {}, deps, logger);

    assertErrorResponse(response);
    expect(response.httpStatus).toBe(409);
    expect(response.error).toContain("no active stream context");
  });

  it.each(["completed", "suspended"])(
    "tracks the resumed execution's controller until it settles as %s",
    async (status) => {
      const logger = createLogger();
      const executionId = `exec-resumed-${status}`;
      const controller = createSuspendController();
      let finishResume!: (status: string) => void;
      let closeStream!: () => void;
      const resumedStatus = new Promise<string>((resolve) => {
        finishResume = resolve;
      });
      const streamGate = new Promise<void>((resolve) => {
        closeStream = resolve;
      });
      const resume = vi.fn().mockResolvedValue({
        executionId,
        suspendController: controller,
        status: resumedStatus,
        result: Promise.resolve(null),
        endAt: Promise.resolve(new Date("2026-01-01T00:00:00.000Z")),
      });
      const { deps } = createDeps({
        streamFactory: () => ({
          executionId,
          async *[Symbol.asyncIterator]() {
            yield { type: "workflow-start", executionId };
            await streamGate;
          },
          resume,
        }),
      });
      const response = await handleStreamWorkflow("wf-1", { input: {} }, deps, logger);
      if (isErrorResponse(response)) {
        throw new Error(response.error);
      }
      const reader = response.getReader();
      await readSSEEvent(reader);
      const active = deps.workflowRegistry.activeExecutions;
      expect(active.get(executionId)).toBeDefined();
      expect(active.get(executionId)).not.toBe(controller);

      const pending = handleResumeWorkflow("wf-1", executionId, { resumeData: {} }, deps, logger);
      const duplicate = handleResumeWorkflow("wf-1", executionId, { resumeData: {} }, deps, logger);
      try {
        expect(resume).toHaveBeenCalledTimes(1);
        await expect(duplicate).resolves.toMatchObject({ success: false, httpStatus: 409 });
        await new Promise<void>((resolve) => setImmediate(resolve));
        expect(active.get(executionId)).toBe(controller);
        const whileRunning = await handleResumeWorkflow(
          "wf-1",
          executionId,
          { resumeData: {} },
          deps,
          logger,
        );
        expect(whileRunning).toMatchObject({ success: false, httpStatus: 409 });

        finishResume(status);
        await expect(pending).resolves.toMatchObject({ success: true, data: { status } });
        expect(active.has(executionId)).toBe(false);
      } finally {
        finishResume(status);
        await Promise.all([pending, duplicate]);
        closeStream();
        await reader.cancel();
        await new Promise<void>((resolve) => setImmediate(resolve));
      }
    },
  );

  it("resumes the same stream without rerunning completed tool work or counting usage twice", async () => {
    const logger = createLogger();
    const memory = new MemoryV2({ storage: new InMemoryStorageAdapter() });
    const registry = WorkflowRegistry.getInstance();
    const writes: string[] = [];
    const write = createTool({
      name: "record_entry",
      description: "Append an entry to the test ledger",
      parameters: z.object({ entry: z.string() }),
      execute: async ({ entry }) => {
        writes.push(entry);
        return { recorded: true };
      },
    });
    const usage = (input: number, output: number) => ({
      inputTokens: { total: input, noCache: input, cacheRead: undefined, cacheWrite: undefined },
      outputTokens: { total: output, text: output, reasoning: undefined },
    });
    const responseSchema = z.object({ result: z.string() });
    const writeAgent = new Agent({
      name: "Ledger writer",
      instructions: "Record the entry and return the result.",
      tools: [write],
      maxSteps: 3,
      model: new MockLanguageModelV3({
        doGenerate: [
          {
            content: [
              {
                type: "tool-call",
                toolCallId: "ledger-entry-1",
                toolName: write.name,
                input: '{"entry":"confirmed order"}',
              },
            ],
            finishReason: { unified: "tool-calls", raw: "tool-calls" },
            usage: usage(0, 0),
            warnings: [],
          },
          {
            content: [{ type: "text", text: '{"result":"recorded"}' }],
            finishReason: { unified: "stop", raw: "stop" },
            usage: usage(23, 7),
            warnings: [],
          },
        ],
      }),
    });
    const finishAgent = new Agent({
      name: "Ledger reviewer",
      instructions: "Confirm the recorded entry.",
      model: new MockLanguageModelV3({
        doGenerate: {
          content: [{ type: "text", text: '{"result":"approved"}' }],
          finishReason: { unified: "stop", raw: "stop" },
          usage: usage(13, 2),
          warnings: [],
        },
      }),
    });
    const workflow = createWorkflowChain({
      id: "wf-resume-usage",
      name: "Resume usage",
      input: z.object({ prompt: z.string() }),
      result: responseSchema,
      memory,
    })
      .andAgent(({ data }) => data.prompt, writeAgent, { schema: responseSchema })
      .andThen({
        id: "approval",
        resumeSchema: z.object({ approved: z.boolean() }),
        execute: async ({ data, resumeData, suspend }) => {
          if (!resumeData?.approved) {
            await suspend("Approval required");
          }
          return data;
        },
      })
      .andAgent(({ data }) => data.result, finishAgent, { schema: responseSchema })
      .toWorkflow();
    registry.registerWorkflow(workflow);
    const deps: ServerProviderDeps = { ...createDeps().deps, workflowRegistry: registry };

    try {
      const response = await handleStreamWorkflow(
        workflow.id,
        { input: { prompt: "Record the confirmed order." } },
        deps,
        logger,
      );
      if (isErrorResponse(response)) {
        throw new Error(response.error);
      }
      const reader = response.getReader();
      try {
        const before: ParsedSSEEvent[] = [];
        let event: ParsedSSEEvent;
        do {
          event = await readSSEEvent(reader);
          before.push(event);
        } while (event.data.type !== "workflow-suspended");

        const { executionId } = event.data;
        if (typeof executionId !== "string") {
          throw new Error("Suspended stream did not expose its execution ID");
        }
        expect(writes).toEqual(["confirmed order"]);
        expect(event.data).toMatchObject({
          metadata: {
            suspension: {
              checkpoint: { usage: { promptTokens: 23, completionTokens: 7, totalTokens: 30 } },
            },
          },
        });
        const completedSteps = (events: ParsedSSEEvent[]) =>
          events.filter(({ data }) => data.type === "step-complete").map(({ data }) => data.stepIndex);
        expect(completedSteps(before)).toEqual([0]);

        await expect(
          handleResumeWorkflow(
            workflow.id,
            executionId,
            { resumeData: { approved: true } },
            deps,
            logger,
          ),
        ).resolves.toMatchObject({
          success: true,
          data: { executionId, status: "completed", result: { result: "approved" } },
        });

        const after: ParsedSSEEvent[] = [];
        do {
          event = await readSSEEvent(reader);
          after.push(event);
        } while (event.data.type !== "workflow-result");
        expect(after.every(({ data }) => data.executionId === executionId)).toBe(true);
        expect(after.some(({ data }) => data.type === "step-start" && data.stepIndex === 0)).toBe(
          false,
        );
        expect(completedSteps(after)).toEqual([1, 2]);
        expect(writes).toEqual(["confirmed order"]);
        expect(event.data).toMatchObject({
          type: "workflow-result",
          status: "completed",
          result: { result: "approved" },
        });
        expect((await memory.getWorkflowState(executionId))?.metadata?.usage).toMatchObject({
          promptTokens: 36,
          completionTokens: 9,
          totalTokens: 45,
        });
        expect((await reader.read()).done).toBe(true);
      } finally {
        await reader.cancel();
      }
    } finally {
      registry.unregisterWorkflow(workflow.id);
    }
  });

  it("attaches to active stream and replays from sequence cursor", async () => {
    const logger = createLogger();

    let releaseSecondEvent: (() => void) | null = null;
    const secondEventReady = new Promise<void>((resolve) => {
      releaseSecondEvent = resolve;
    });

    const executionId = "exec-stream-1";
    const { deps } = createDeps({
      workflowState: {
        id: executionId,
        workflowId: "wf-1",
        workflowName: "Workflow 1",
        status: "running",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      streamFactory: () => ({
        executionId,
        [Symbol.asyncIterator]: async function* () {
          yield {
            type: "workflow-start",
            executionId,
            from: "Workflow 1",
            status: "running",
            timestamp: new Date().toISOString(),
          };

          await secondEventReady;

          yield {
            type: "step-complete",
            executionId,
            from: "Step 1",
            status: "success",
            timestamp: new Date().toISOString(),
          };
        },
        result: Promise.resolve({ ok: true }),
        status: Promise.resolve("completed"),
        endAt: Promise.resolve(new Date("2026-01-01T00:00:00.000Z")),
      }),
    });

    const initialStreamResponse = await handleStreamWorkflow("wf-1", { input: {} }, deps, logger);
    expect(isErrorResponse(initialStreamResponse)).toBe(false);

    if (isErrorResponse(initialStreamResponse)) {
      return;
    }

    const primaryReader = initialStreamResponse.getReader();
    const firstEvent = await readSSEEvent(primaryReader);
    expect(firstEvent.data.type).toBe("workflow-start");

    const attachResponse = await handleAttachWorkflowStream(
      "wf-1",
      executionId,
      {
        fromSequence: firstEvent.id,
      },
      deps,
      logger,
    );
    expect(isErrorResponse(attachResponse)).toBe(false);

    if (isErrorResponse(attachResponse)) {
      return;
    }

    const attachedReader = attachResponse.getReader();

    expect(releaseSecondEvent).not.toBeNull();
    releaseSecondEvent?.();

    const primarySecond = await readSSEEvent(primaryReader);
    expect(primarySecond.data.type).toBe("step-complete");

    const attachedSecond = await readSSEEvent(attachedReader);
    expect(attachedSecond.data.type).toBe("step-complete");

    const primaryFinal = await readSSEEvent(primaryReader);
    expect(primaryFinal.data.type).toBe("workflow-result");

    const attachedFinal = await readSSEEvent(attachedReader);
    expect(attachedFinal.data.type).toBe("workflow-result");
  });

  it.each([
    {
      action: "suspend",
      error: "not found",
      handler: handleSuspendWorkflow,
      method: "suspend",
    },
    {
      action: "cancel",
      error: "No active execution found",
      handler: handleCancelWorkflow,
      method: "cancel",
    },
  ])(
    "rejects $action requests on the wrong workflow route",
    async ({ action, error, handler, method }) => {
      const { controller, deps, executionId, logger, releaseStream, streamReader } =
        await startBlockingWorkflowExecution(action);

      const wrongRouteResponse = await handler(
        executionId,
        { __workflowId: "wf-2", reason: "wrong route" },
        deps,
        logger,
      );

      expect(wrongRouteResponse.success).toBe(false);
      expect((wrongRouteResponse as ErrorResponse).error).toContain(error);
      expect(controller[method]).not.toHaveBeenCalled();
      expect(deps.workflowRegistry.activeExecutions?.has(executionId)).toBe(true);

      const missingRouteResponse = await handler(
        executionId,
        { reason: "missing route id" } as any,
        deps,
        logger,
      );

      expect(missingRouteResponse.success).toBe(false);
      expect((missingRouteResponse as ErrorResponse).error).toContain(error);
      expect(controller[method]).not.toHaveBeenCalled();
      expect(deps.workflowRegistry.activeExecutions?.has(executionId)).toBe(true);

      const correctRouteResponse = await handler(
        executionId,
        { __workflowId: "wf-1", reason: "correct route" },
        deps,
        logger,
      );

      expect(correctRouteResponse.success).toBe(true);
      expect(controller[method]).toHaveBeenCalledWith("correct route");
      expect(deps.workflowRegistry.activeExecutions?.has(executionId)).toBe(false);

      releaseStream();
      await streamReader.cancel();
    },
  );
});
