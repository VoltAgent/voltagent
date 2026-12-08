import { createHash, randomBytes, randomUUID } from "node:crypto";
import { AuthenticationError, Boxd, NotFoundError } from "@boxd-sh/sdk";
import { Workspace } from "@voltagent/core";
import { describe, expect, it } from "vitest";
import { BoxdSandbox } from "./index";

// Runs against real boxd machines. Opt in with BOXD_E2E=1 and BOXD_API_KEY
// (plus BOXD_ORG and BOXD_REGION if you use them):
//
//   BOXD_E2E=1 pnpm --filter @voltagent/sandbox-boxd test:e2e
//
// Each test deletes the machine it created. BOXD_E2E_NAME_PREFIX sets the
// machine name prefix and BOXD_E2E_LABELS adds labels ("k=v,k2=v2").
const enabled = process.env.BOXD_E2E === "1";
const prefix = process.env.BOXD_E2E_NAME_PREFIX ?? "voltagent-e2e-";
const labels = Object.fromEntries(
  (process.env.BOXD_E2E_LABELS ?? "")
    .split(",")
    .filter((pair) => pair.includes("="))
    .map((pair) => pair.split("=", 2) as [string, string]),
);
const sha256 = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");

describe.skipIf(!enabled)("BoxdSandbox on a real boxd machine", () => {
  it("runs a workspace's commands and deletes the machine on destroy", async () => {
    const sandbox = new BoxdSandbox({
      createParams: { name: `${prefix}${randomUUID().slice(0, 8)}`, labels },
    });
    const workspace = new Workspace({ sandbox });
    let machineId: string | undefined;

    try {
      const uname = await workspace.sandbox?.execute({ command: "uname -s" });
      expect(uname).toMatchObject({ stdout: "Linux\n", exitCode: 0, timedOut: false });

      const { client, machine } = await sandbox.getSandbox();
      machineId = machine.id;
      console.info(`boxd e2e machine ${machine.id} ${machine.name}`);
      expect(machine.networking.isolated).toBe(true);

      const chunks: string[] = [];
      const shell = await workspace.sandbox?.execute({
        command: "sh",
        args: ["-c", 'echo out; echo "$GREETING from $(pwd)" >&2; exit 4'],
        env: { GREETING: "hi there" },
        cwd: "/tmp",
        onStdout: (chunk) => chunks.push(chunk),
      });
      expect(shell).toMatchObject({ stdout: "out\n", stderr: "hi there from /tmp\n", exitCode: 4 });
      expect(chunks.join("")).toBe("out\n");

      const stdin = await workspace.sandbox?.execute({
        command: "wc",
        args: ["-c"],
        stdin: "hello",
      });
      expect(stdin?.stdout.trim()).toBe("5");

      await workspace.sandbox?.execute({ command: "sh", args: ["-c", "echo kept > ~/state.txt"] });
      const state = await workspace.sandbox?.execute({
        command: "cat",
        args: ["/home/boxd/state.txt"],
      });
      expect(state?.stdout).toBe("kept\n");

      const slow = await workspace.sandbox?.execute({ command: "sleep 300", timeoutMs: 2000 });
      expect(slow).toMatchObject({ timedOut: true, exitCode: null });
      expect(slow?.durationMs).toBeLessThan(15000);
      const left = await workspace.sandbox?.execute({ command: "pgrep", args: ["-x", "sleep"] });
      expect(left).toMatchObject({ stdout: "", exitCode: 1 });

      const instant = await workspace.sandbox?.execute({ command: "sleep 30", timeoutMs: 1 });
      expect(instant).toMatchObject({ timedOut: true, exitCode: null });
      expect(instant?.durationMs).toBeLessThan(5000);

      const controller = new AbortController();
      const stopping = workspace.sandbox?.execute({
        command: "sleep 30",
        signal: controller.signal,
      });
      setTimeout(() => controller.abort(), 0);
      expect(await stopping).toMatchObject({ aborted: true, exitCode: null });

      const flood = await workspace.sandbox?.execute({
        command: "head",
        args: ["-c", "2000000", "/dev/zero"],
        maxOutputBytes: 1000,
      });
      expect(flood).toMatchObject({ stdoutTruncated: true, exitCode: 0 });
      expect(flood?.stdout).toHaveLength(1000);

      const data = randomBytes(5 * 1024 * 1024);
      await client.machines.files.upload(machine.id, "/home/boxd/blob.bin", data);
      const remote = await workspace.sandbox?.execute({
        command: "sha256sum",
        args: ["/home/boxd/blob.bin"],
      });
      expect(remote?.stdout.split(" ")[0]).toBe(sha256(data));
      const back = await client.machines.files.download(machine.id, "/home/boxd/blob.bin");
      expect(sha256(back)).toBe(sha256(data));

      await client.machines.stop(machine.id);
      const afterStop = await workspace.sandbox?.execute({ command: "echo", args: ["back"] });
      expect(afterStop).toMatchObject({ stdout: "back\n", exitCode: 0 });
    } finally {
      await workspace.destroy();
    }

    expect(machineId).toBeDefined();
    const boxd = new Boxd();
    try {
      await expect(boxd.machines.get(machineId as string)).rejects.toBeInstanceOf(NotFoundError);
    } finally {
      await boxd.close();
    }
  }, 300000);

  it("fails with an authentication error for a wrong API key", async () => {
    const sandbox = new BoxdSandbox({ apiKey: "not-a-real-key" });
    await expect(sandbox.execute({ command: "true" })).rejects.toBeInstanceOf(AuthenticationError);
    await sandbox.destroy();
  }, 60000);
});
