import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { isDeepStrictEqual } from "node:util";
import type { Jobs } from "@primitivesystemsdev/sdk";
import { createTool, createWorkflowChain } from "@voltagent/core";
import { z } from "zod";

const request = z.object({ requestId: z.string().uuid() });
const simulation = z
  .object({
    seed: z.number().int().min(1).max(2147483646),
    stock: z.number().int().min(0).max(10000),
    trials: z.number().int().min(1).max(1000000),
  })
  .strict();
const decision = request.extend({ input: simulation, approved: z.boolean() }).strict();
const phase = z.enum(["waiting", "denied", "unknown", "accepted"]);

// The SDK checks IDs synchronously when it builds a run URL.
const runId = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const runStatus = z.enum([
  "queued",
  "starting",
  "running",
  "retry_wait",
  "cancel_requested",
  "cancelled",
  "timed_out",
  "failed",
  "succeeded",
]);

export function backgroundJob(db: DatabaseSync, jobs: Jobs) {
  db.exec(`CREATE TABLE IF NOT EXISTS simulations (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, seed INTEGER, stock INTEGER, trials INTEGER,
    phase TEXT NOT NULL DEFAULT 'waiting', run_id TEXT UNIQUE
  )`);

  function prepare(owner: string, input: z.infer<typeof simulation>) {
    if (!owner) throw new Error("Sign in first");
    const { seed, stock, trials } = simulation.parse(input);
    const requestId = randomUUID();
    db.prepare("INSERT INTO simulations (id,owner,seed,stock,trials) VALUES (?,?,?,?,?)").run(
      requestId,
      owner,
      seed,
      stock,
      trials,
    );
    return { requestId };
  }

  function lookup(id: string, owner?: string) {
    return owner
      ? db.prepare("SELECT * FROM simulations WHERE id = ? AND owner = ?").get(id, owner)
      : undefined;
  }

  const submit = createWorkflowChain({
    id: "submit-simulation",
    name: "Approve a background simulation",
    input: request,
    resumeSchema: decision,
    result: z.object({ phase }),
  })
    .andThen({
      id: "approve",
      resumeSchema: decision,
      execute: async ({ data, state, resumeData, suspend }) => {
        const { requestId } = data;
        const row = lookup(requestId, state.userId);
        if (!row) throw new Error("Request unavailable");
        if (row.phase !== "waiting") return { phase: phase.parse(row.phase) };
        const input = simulation.parse({ seed: row.seed, stock: row.stock, trials: row.trials });
        const current = { requestId, input };
        if (!resumeData) return suspend("Approve one potentially billable inventory run?", current);
        const { approved, ...reviewed } = decision.parse(resumeData);
        if (!isDeepStrictEqual(reviewed, current))
          return suspend(
            "Request changed. Review again before approving a potentially billable run.",
            current,
          );
        // Commit before sending. Another execution of this step cannot send a second POST.
        const claim = db
          .prepare(
            `UPDATE simulations SET phase = ? WHERE id = ? AND owner = ? AND phase = 'waiting'
             AND seed = ? AND stock = ? AND trials = ?`,
          )
          .run(
            approved ? "unknown" : "denied",
            requestId,
            row.owner,
            input.seed,
            input.stock,
            input.trials,
          );
        if (!claim.changes || !approved)
          return { phase: phase.parse(lookup(requestId, state.userId)?.phase) };

        try {
          const receipt = await jobs.runs.create("inventory", { input, idempotencyKey: requestId });
          if (receipt.job !== "inventory" || !runId.safeParse(receipt.id).success)
            return { phase: "unknown" as const };
          db.prepare("UPDATE simulations SET phase = 'accepted', run_id = ? WHERE id = ?").run(
            receipt.id,
            requestId,
          );
          return { phase: "accepted" as const };
        } catch {
          // A missing receipt doesn't tell us whether the remote job started.
          return { phase: "unknown" as const };
        }
      },
    })
    .toWorkflow();

  const status = createTool({
    name: "simulationStatus",
    description: "Read the current user's simulation without launching work.",
    parameters: request,
    execute: async ({ requestId }, context) => {
      const row = lookup(requestId, context?.userId);
      if (!row) return { status: "unavailable" };
      if (!row.run_id) return { status: phase.parse(row.phase) };
      const saved = runId.safeParse(row.run_id);
      if (!saved.success) return { status: "unavailable" };
      const run = await jobs.runs.get(saved.data).catch(() => null);
      if (!run) return { status: "read_failed" };
      if (run.job !== "inventory" || run.id !== row.run_id) return { status: "unavailable" };
      const state = runStatus.safeParse(run.status);
      if (!state.success) return { status: "unavailable" };
      if (state.data !== "succeeded") return { status: state.data };
      const result = z
        .object({
          trials: z.literal(Number(row.trials)),
          stockouts: z.number().int().min(0).max(Number(row.trials)),
        })
        .safeParse(run.output);
      return result.success
        ? { status: state.data, ...result.data }
        : { status: "result_unavailable" };
    },
  });

  return { prepare, submit, status };
}
