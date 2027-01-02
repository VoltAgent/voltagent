import { NestedWorkflowSuspendedError, PARENT_EXECUTION_ID } from "../internal/state";
import type { WorkflowExecuteContext } from "../internal/types";
import type { InternalWorkflow, WorkflowStepWorkflow } from "./types";

/**
 * Creates an async function step for the workflow
 *
 * EXPERIMENTAL: This step is experimental and doesn't directly hook into or support the Observability
 *
 * @example
 * ```ts
 * const nestedWorkflow = createWorkflow(
 *   andThen({
 *     id: "nested-process",
 *     execute: async ({ data }) => {
 *       const processed = await someAsyncOperation(data.value);
 *       return { ...data, processed };
 *     }
 *   })
 * );
 *
 * const w = createWorkflow(
 *   andThen({
 *     id: "main-process",
 *     execute: async ({ data }) => {
 *       const processed = await someAsyncOperation(data.value);
 *       return { ...data, processed };
 *     }
 *   }),
 *   andWorkflow(nestedWorkflow)
 * );
 * ```
 *
 * @param workflow - The workflow to execute as a step
 * @returns A workflow step that executes the function and returns the result
 */
export function andWorkflow<INPUT, DATA, RESULT, SUSPEND_DATA = any, RESUME_DATA = any>(
  workflow: InternalWorkflow<INPUT, DATA, RESULT>,
) {
  return {
    type: "workflow",
    workflow,
    id: workflow.id,
    name: workflow.name,
    purpose: workflow.purpose,
    execute: async (context: WorkflowExecuteContext<INPUT, DATA, SUSPEND_DATA, RESUME_DATA>) => {
      // The child needs its own storage key, but the parent owns recovery.
      const options = {
        [PARENT_EXECUTION_ID]: context.state.executionId,
        active: context.state.active,
        conversationId: context.state.conversationId,
        userId: context.state.userId,
        context: context.state.context,
      };
      const child = await workflow.run(context.data, options);
      // Resuming this step would start a fresh child, not resume the approval.
      if (child.status === "suspended") {
        throw new NestedWorkflowSuspendedError(workflow.id, child.executionId);
      }
      if (child.status === "error") {
        throw child.error ?? new Error(`Nested workflow '${workflow.id}' failed`);
      }
      if (child.status === "cancelled") {
        return context.abort();
      }
      return child.result;
    },
  } as WorkflowStepWorkflow<INPUT, DATA, RESULT, SUSPEND_DATA, RESUME_DATA>;
}
