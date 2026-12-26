import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { Memory } from "../../memory";
import { InMemoryStorageAdapter } from "../../memory/adapters/storage/in-memory";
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
    const copied = { executionId: "root", parentExecutionId: "other" };
    await workflow.run({}, { executionId: "root", metadata: { __voltagent_nested_run: copied } });
    await memory.updateWorkflowState(original.executionId, { status: "running" });
    await memory.updateWorkflowState("root", { status: "running" });
    const summary = await workflow.restartAllActive();
    expect(summary.failed).toEqual([]);
    expect(summary.restarted.sort()).toEqual([original.executionId, "root"].sort());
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
});
