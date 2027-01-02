import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { z } from "zod";
import { Memory } from "../../memory";
import { InMemoryStorageAdapter } from "../../memory/adapters/storage/in-memory";
import type { WorkflowStateEntry } from "../../memory/types";
import { createWorkflow } from "../core";
import { WorkflowRegistry } from "../registry";
import { andAll } from "./and-all";
import { andThen } from "./and-then";
import { andWorkflow } from "./and-workflow";
import type { InternalWorkflow } from "./types";

describe.sequential("andWorkflow", () => {
  const memoryInstances: Memory[] = [];

  // Helper function to create test stores
  const createTestStores = () => {
    const memory = new Memory({ storage: new InMemoryStorageAdapter() });
    memoryInstances.push(memory);
    return { memory };
  };

  afterEach(async () => {
    // Clear storage instances
    memoryInstances.length = 0;

    // Clear workflow registry
    const registry = WorkflowRegistry.getInstance();
    // @ts-ignore - accessing private property for cleanup
    registry.workflows.clear();
  });

  it("should run the nested workflow", async () => {
    const nestedWorkflow = createWorkflow(
      {
        id: "nested",
        name: "nested",
        result: z.object({
          processed: z.boolean(),
          workflow: z.string(),
          count: z.number(),
        }),
        ...createTestStores(),
      },
      andThen({
        id: "nested-step",
        execute: async () => {
          return { workflow: "is-nested", processed: true, count: 1 };
        },
      }),
      andThen({
        id: "nested-step-2",
        execute: async (ctx) => {
          return { workflow: "is-nested", processed: true, count: ctx.data.count + 1 };
        },
      }),
    );

    const workflow = createWorkflow(
      {
        id: "root",
        name: "root",
        result: z.object({
          processed: z.boolean(),
          workflow: z.string().nullable(),
        }),
        ...createTestStores(),
      },
      andThen({
        id: "root-step",
        execute: async () => {
          return { processed: false };
        },
      }),
      andWorkflow(nestedWorkflow),
    );

    const registry = WorkflowRegistry.getInstance();
    registry.registerWorkflow(nestedWorkflow);
    registry.registerWorkflow(workflow);

    const result = await workflow.run({});

    expect(result.result).toEqual({
      processed: true,
      workflow: "is-nested",
      count: 2,
    });
  });

  it.each(["alone", "parallel", "failing sibling", "nested group"])(
    "stops at a suspended child without retrying the approval (%s)",
    async (mode) => {
      const { memory } = createTestStores();
      const approvals: string[] = [];
      const publish = vi.fn(async () => "published");
      const child = createWorkflow(
        { id: "child", name: "child", memory, result: z.string() },
        andThen({
          id: "approve",
          execute: async ({ state, suspend }) => {
            approvals.push(state.executionId);
            return suspend("Needs approval");
          },
        }),
      );
      const approval = andWorkflow(child);
      const checks = andAll({
        id: "checks",
        steps: [
          andThen({
            id: "other",
            execute: async () => {
              if (mode !== "parallel") throw new Error("Unavailable");
              return "ok";
            },
          }),
          approval,
        ],
      });
      const config = { id: "parent", name: "parent", memory, result: z.string() };
      const parent =
        mode === "alone"
          ? createWorkflow(config, approval, andThen({ id: "publish", execute: publish }))
          : mode === "nested group"
            ? createWorkflow(
                config,
                andAll({ id: "group", steps: [checks] }),
                andThen({ id: "publish", execute: publish }),
              )
            : createWorkflow(config, checks, andThen({ id: "publish", execute: publish }));

      const run = await parent.run({}, { retryConfig: { attempts: 2 } });
      expect(publish).not.toHaveBeenCalled();
      expect(approvals).toHaveLength(1);
      expect(run.status).toBe("error");
      expect(run.error).toMatchObject({ message: expect.stringContaining(approvals[0]) });
      expect((await memory.getWorkflowState(run.executionId))?.status).toBe("error");
      expect((await memory.getWorkflowState(approvals[0]))?.status).toBe("suspended");
    },
  );

  it("accepts a completed child with a null result", async () => {
    const { memory } = createTestStores();
    const child = createWorkflow(
      { id: "nullable", name: "nullable", memory, result: z.string().nullable() },
      andThen({ id: "empty", execute: async () => null }),
    );
    const step = andWorkflow(child);
    expectTypeOf(step.execute).returns.resolves.toEqualTypeOf<string | null>();
    const parent = createWorkflow(
      { id: "parent", name: "parent", memory, result: z.string().nullable() },
      step,
    );
    expect(await parent.run({})).toMatchObject({ status: "completed", result: null });
  });

  it("still retries a failed child step on a transient error", async () => {
    const { memory } = createTestStores();
    const work = vi.fn().mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValue("ok");
    const child = createWorkflow(
      { id: "child", name: "child", memory, result: z.string() },
      andThen({ id: "work", execute: work }),
    );
    const parent = createWorkflow(
      { id: "parent", name: "parent", memory, result: z.string() },
      andWorkflow(child),
    );
    const run = await parent.run({}, { retryConfig: { attempts: 1 } });
    expect(work).toHaveBeenCalledTimes(2);
    expect(run).toMatchObject({ status: "completed", result: "ok" });
  });

  it("does not advance or retry when the child cancels", async () => {
    const { memory } = createTestStores();
    const child = createWorkflow(
      { id: "child", name: "child", memory, result: z.string() },
      andThen({ id: "stop", execute: async ({ abort }) => abort() }),
    );
    const parent = createWorkflow(
      { id: "parent", name: "parent", memory, result: z.array(z.string()) },
      andAll({
        id: "checks",
        steps: [
          andThen({
            id: "other",
            execute: async () => {
              throw new Error("Unavailable");
            },
          }),
          andWorkflow(child),
        ],
      }),
    );
    const run = await parent.run({}, { retryConfig: { attempts: 1 } });
    expect(run.status).toBe("cancelled");
    expect(await memory.queryWorkflowRuns({ workflowId: child.id })).toHaveLength(1);
  });

  it("does not treat caller metadata as a parent assignment", async () => {
    const { memory } = createTestStores();
    const workflow = createWorkflow(
      { id: "independent", name: "independent", memory, result: z.string() },
      andThen({ id: "work", execute: async () => "ok" }),
    );
    const metadata = { __voltagent_nested_run: "legacy-value" };
    const original = await workflow.run({}, { metadata });
    const replay = await workflow.timeTravel({ executionId: original.executionId, stepId: "work" });
    const state = await memory.getWorkflowState(replay.executionId);
    expect(state?.metadata).toMatchObject(metadata);
    const copied = {
      kind: "voltagent.andWorkflow/v1",
      executionId: "root",
      parentExecutionId: "other",
    };
    await workflow.run({}, { executionId: "root", metadata: { __voltagent_nested_run: copied } });
    await memory.updateWorkflowState(original.executionId, { status: "running" });
    await memory.updateWorkflowState("root", { status: "running" });
    const summary = await workflow.restartAllActive();
    expect(summary.failed).toEqual([]);
    expect(summary.restarted.sort()).toEqual([original.executionId, "root"].sort());
  });

  it("restarts a stored legacy root even if its metadata names a parent and its own ID", async () => {
    const { memory } = createTestStores();
    const workflow = createWorkflow(
      { id: "independent", name: "independent", memory, result: z.string() },
      andThen({ id: "work", execute: async () => "ok" }),
    );
    // Load a pre-upgrade record directly, bypassing the new run() metadata filter.
    const executionId = "legacy-root";
    await memory.setWorkflowState(executionId, {
      id: executionId,
      workflowId: workflow.id,
      workflowName: "independent",
      input: {},
      status: "running",
      metadata: { __voltagent_nested_run: { executionId, parentExecutionId: "other" } },
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(await workflow.restartAllActive()).toEqual({ restarted: [executionId], failed: [] });
    expect((await memory.getWorkflowState(executionId))?.status).toBe("completed");
  });

  it("leaves interrupted children to their parent but restarts an independent replay", async () => {
    const { memory } = createTestStores();
    const recovery = createTestStores().memory;
    const calls: string[] = [];
    const build = (store: Memory) => {
      const child = createWorkflow(
        { id: "child", name: "child", memory: store, result: z.string() },
        andThen({
          id: "review",
          execute: async ({ state }) => {
            calls.push(state.executionId);
            // Preserve the running records as a second worker would see them.
            if (store === memory) {
              const running = await store.queryWorkflowRuns({ status: "running" });
              for (const run of running) {
                await recovery.setWorkflowState(run.id, run);
              }
            }
            return "done";
          },
        }),
      );
      const parent = createWorkflow(
        { id: "parent", name: "parent", memory: store, result: z.string() },
        andWorkflow(child as InternalWorkflow<unknown, unknown, string>),
      );
      return { parent, child };
    };

    const original = build(memory);
    const parent = await original.parent.run({ topic: "agents" });
    const replay = await original.child.timeTravel({ executionId: calls[0], stepId: "review" });
    expect(await recovery.queryWorkflowRuns({ status: "running" })).toHaveLength(3);

    const restored = build(recovery);
    const summary = await restored.child.restartAllActive();
    expect(summary).toEqual({ restarted: [replay.executionId], failed: [] });
    expect(calls).toHaveLength(3);
    expect(await restored.parent.restartAllActive()).toEqual({
      restarted: [parent.executionId],
      failed: [],
    });
    // Parent completion does not prove that an older child attempt has stopped.
    expect((await recovery.getWorkflowState(calls[0]))?.status).toBe("running");
    expect(await restored.child.restartAllActive()).toEqual({ restarted: [], failed: [] });
    expect(calls).toHaveLength(4);
  });

  it("restarts a parent after parallel child workflows without rerunning either child", async () => {
    const { memory } = createTestStores();
    const recovery = createTestStores().memory;
    const childIds: string[] = [];
    const child = (id: string) =>
      createWorkflow(
        { id, name: id, memory, result: z.string() },
        andThen({
          id: "review",
          execute: async ({ state }) => {
            childIds.push(state.executionId);
            return id;
          },
        }),
      ) as InternalWorkflow<unknown, unknown, string>;

    const parent = createWorkflow(
      { id: "parent", name: "parent", memory, result: z.array(z.string()) },
      andAll({
        id: "reviews",
        steps: [andWorkflow(child("writer")), andWorkflow(child("editor"))],
      }),
      andThen({
        id: "publish",
        execute: async ({ data, state }) => {
          // Copy the durable state at the step boundary, before the parent finishes.
          const checkpoint = await memory.getWorkflowState(state.executionId);
          if (checkpoint && !(await recovery.getWorkflowState(state.executionId))) {
            await recovery.setWorkflowState(state.executionId, checkpoint);
          }
          return data;
        },
      }),
    );

    const initial = await parent.run({ topic: "agents" });
    expect(initial.result).toEqual(["writer", "editor"]);
    const restarted = await parent.restart(initial.executionId, { memory: recovery });
    expect(restarted.result).toEqual(initial.result);
    expect(childIds).toHaveLength(2);
    expect(new Set([initial.executionId, ...childIds]).size).toBe(3);
  });

  it.each(["same", "reloaded"])(
    "keeps a child parent-owned across an explicit restart before its first checkpoint (%s module)",
    async (module) => {
      let step = andWorkflow;
      if (module === "reloaded") {
        // A separate module instance models loading the step and child from different bundles.
        vi.resetModules();
        step = (await import("./and-workflow")).andWorkflow;
        expect(step).not.toBe(andWorkflow);
      }

      const { memory } = createTestStores();
      const snapshots: WorkflowStateEntry[] = [];
      const child = createWorkflow(
        { id: "child", name: "child", memory, result: z.string() },
        andThen({
          id: "work",
          execute: async ({ state }) => {
            const running = await memory.getWorkflowState(state.executionId);
            if (running) snapshots.push(running);
            return "done";
          },
        }),
      );
      const parent = createWorkflow(
        { id: "parent", name: "parent", memory, result: z.string() },
        step(child as InternalWorkflow<unknown, unknown, string>),
      );
      const original = await parent.run({});
      expect(original.result).toBe("done");

      // Restore each running snapshot as if the worker exited during the first step.
      const [first] = snapshots;
      expect(first).toMatchObject({ workflowId: child.id, status: "running" });
      await memory.setWorkflowState(first.id, first);
      expect(await child.restartAllActive()).toEqual({ restarted: [], failed: [] });
      expect((await child.restart(first.id)).result).toBe("done");
      expect(snapshots).toHaveLength(2);
      const [, second] = snapshots;
      expect(second).toMatchObject({
        id: first.id,
        workflowId: child.id,
        status: "running",
        metadata: {
          __voltagent_nested_run: {
            kind: "voltagent.andWorkflow/v1",
            executionId: first.id,
            parentExecutionId: original.executionId,
          },
        },
      });
      await memory.setWorkflowState(second.id, second);
      expect(await child.restartAllActive()).toEqual({ restarted: [], failed: [] });
      expect(snapshots).toHaveLength(2);
    },
  );
});
