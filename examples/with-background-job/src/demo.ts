import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { mock } from "node:test";
import { Jobs } from "@primitivesystemsdev/sdk";

// Only this standalone demo replaces fetch. Never do this in a server.
const origin = "http://127.0.0.1:4310";
const jobs = new Jobs({ baseUrl: origin, apiKey: "demo-only", retries: 0 });
const input = { seed: 41, stock: 300, trials: 100000 };
const receipt = { id: "run_demo", job: "inventory" };
const posts: string[] = [];
let reads = 0;
let reply: "accepted" | "lost" | "malformed" = "accepted";
const fetchStub = mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
  if (url === `${origin}/v1/jobs/inventory/runs` && init.method === "POST") {
    posts.push(new Headers(init.headers).get("idempotency-key") ?? "");
    assert.deepEqual(JSON.parse(String(init.body)), { input });
    if (reply === "lost") throw new Error("Lost acknowledgement");
    if (reply === "malformed") return Response.json({ ...receipt, id: "run/bad" });
    return Response.json({ ...receipt, status: "queued" });
  }
  assert.equal(url, `${origin}/v1/runs/run_demo`);
  assert.equal(init.method, "GET");
  reads++;
  if (reads === 1) return Response.json({ ...receipt, status: "running" });
  if (reads === 2) throw new Error("Read interrupted");
  if (reads === 3) return Response.json({ ...receipt, status: "succeeded", output: null });
  if (reads === 4) return Response.json({ ...receipt, status: { internal: "unexpected" } });
  return Response.json({
    ...receipt,
    status: "succeeded",
    output: { trials: 100000, stockouts: 49415, totalShortfall: 1319085 },
  });
});

// VoltAgent refreshes the model catalog at import in non-production environments.
// Disable that lookup in this standalone process before loading either module.
process.env.NODE_ENV = "production";
const { VoltAgent } = await import("@voltagent/core");
const { backgroundJob } = await import("./jobs.ts");

const dir = mkdtempSync(join(tmpdir(), "background-job-"));
const file = join(dir, "requests.db");
let db = new DatabaseSync(file);
const { prepare, submit } = backgroundJob(db, jobs);

const app = new VoltAgent({ workflows: { submit }, checkDependencies: false });
const owner = { userId: "demo" };

// Simulate a trusted UI returning the decision for the pending request.
async function ask(saved: { requestId: string }) {
  const before = posts.length;
  const pending = await submit.run(saved, owner);
  assert.equal(pending.status, "suspended");
  assert.equal(posts.length, before);
  const suspension = pending.suspension;
  assert.ok(suspension);
  const reviewed = structuredClone(suspension.suspendData);
  assert.deepEqual(reviewed, { ...saved, input });
  return (approved: boolean) =>
    submit.run(saved, {
      ...owner,
      resumeFrom: {
        executionId: pending.executionId,
        checkpoint: suspension.checkpoint,
        resumeStepIndex: suspension.suspendedStepIndex,
        resumeData: { ...reviewed, approved },
      },
    });
}

try {
  const denied = prepare(owner.userId, input);
  const decline = await ask(denied);
  assert.deepEqual((await decline(false)).result, { phase: "denied" });
  assert.equal(posts.length, 0);

  const changed = prepare(owner.userId, input);
  const stale = await ask(changed);
  db.prepare("UPDATE simulations SET stock = stock + 1 WHERE id = ?").run(changed.requestId);
  const again = await stale(true);
  assert.equal(again.status, "suspended");
  assert.deepEqual(again.suspension?.suspendData, { ...changed, input: { ...input, stock: 301 } });
  assert.equal(posts.length, 0);

  const saved = prepare(owner.userId, input);
  const first = await ask(saved);
  const second = await ask(saved);
  const attempts = await Promise.all([first(true), second(true)]);
  assert.ok(attempts.every((attempt) => attempt.status === "completed"));
  assert.deepEqual((await submit.run(saved, owner)).result, { phase: "accepted" });
  assert.deepEqual(posts, [saved.requestId]);

  reply = "lost";
  const lost = prepare(owner.userId, input);
  const approve = await ask(lost);
  assert.deepEqual((await approve(true)).result, { phase: "unknown" });
  assert.deepEqual((await submit.run(lost, owner)).result, { phase: "unknown" });

  reply = "malformed";
  const malformed = prepare(owner.userId, input);
  const confirm = await ask(malformed);
  assert.deepEqual((await confirm(true)).result, { phase: "unknown" });
  assert.deepEqual((await submit.run(malformed, owner)).result, { phase: "unknown" });
  assert.deepEqual(posts, [saved.requestId, lost.requestId, malformed.requestId]);

  db.close();
  db = new DatabaseSync(file);
  const { status } = backgroundJob(db, jobs);
  assert.ok(status.execute);
  assert.deepEqual(await status.execute(saved, { userId: "other" }), { status: "unavailable" });
  assert.deepEqual(await status.execute(lost, owner), { status: "unknown" });
  assert.deepEqual(await status.execute(malformed, owner), { status: "unknown" });
  assert.equal(reads, 0);
  assert.deepEqual(await status.execute(saved, owner), { status: "running" });
  assert.deepEqual(await status.execute(saved, owner), { status: "read_failed" });
  assert.deepEqual(await status.execute(saved, owner), { status: "result_unavailable" });
  assert.deepEqual(await status.execute(saved, owner), { status: "unavailable" });
  const summary = await status.execute(saved, owner);
  assert.deepEqual(summary, { status: "succeeded", trials: 100000, stockouts: 49415 });
  assert.equal(reads, 5);
  assert.equal(fetchStub.mock.callCount(), 8);
  console.log("Denied, approved and lost-receipt checks passed.", summary);
} finally {
  await app.shutdown();
  db.close();
  mock.restoreAll();
  rmSync(dir, { recursive: true, force: true });
}
