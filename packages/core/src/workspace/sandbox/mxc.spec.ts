import { execFileSync } from "node:child_process";
import { promises as fs } from "node:fs";
import * as http from "node:http";
import type { AddressInfo } from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  LocalSandbox,
  type LocalSandboxIsolationOptions,
  detectLocalSandboxIsolation,
} from "./local";
import {
  assertMxcProbe,
  buildMxcEnv,
  encodeMxcRequest,
  quoteWindowsArgument,
  resolveMxcRules,
} from "./mxc";

const isWindows = process.platform === "win32";

const findMxc = (): string | undefined => {
  const binDir = process.env.MXC_BIN_DIR;
  if (!isWindows || !binDir) {
    return undefined;
  }
  const executable = path.join(binDir, process.arch === "arm64" ? "arm64" : "x64", "wxc-exec.exe");
  try {
    assertMxcProbe(execFileSync(executable, ["--probe"], { encoding: "utf-8" }));
    return executable;
  } catch {
    return undefined;
  }
};

const decode = (config: string) => JSON.parse(Buffer.from(config, "base64").toString("utf-8"));

describe("mxc rules", () => {
  it("keeps a read-only path directly under a writable folder", () => {
    const rules = resolveMxcRules({
      readWritePaths: ["C:\\work"],
      readOnlyPaths: ["C:\\", "C:\\work\\config"],
    });

    expect(rules.readwritePaths).toEqual(["C:\\work"]);
    expect(rules.readonlyPaths).toEqual(["C:\\", "C:\\work\\config"]);
    expect(rules.canWrite("C:\\WORK\\src\\a.ts")).toBe(true);
    expect(rules.canWrite("C:\\work\\config\\a.json")).toBe(false);
    expect(rules.canWrite("C:\\workspace")).toBe(false);
  });

  it("refuses a read-only path that commands could move by renaming its folder", () => {
    expect(() =>
      resolveMxcRules({
        readWritePaths: ["C:\\work"],
        readOnlyPaths: ["C:\\work\\app\\config"],
      }),
    ).toThrow("cannot keep 'C:\\work\\app\\config' read-only");

    expect(() =>
      resolveMxcRules({
        readWritePaths: ["C:\\work", "C:\\work\\app"],
        readOnlyPaths: ["C:\\work\\app\\config"],
      }),
    ).toThrow("could rename 'C:\\work\\app'");
  });

  it("accepts a nested read-only path when its folder is read-only too", () => {
    expect(() =>
      resolveMxcRules({
        readWritePaths: ["C:\\work"],
        readOnlyPaths: ["C:\\work\\app", "C:\\work\\app\\config"],
      }),
    ).not.toThrow();
  });

  it("drops writable paths that another writable path covers", () => {
    const rules = resolveMxcRules({
      readWritePaths: ["C:\\work", "C:\\work", "C:\\work\\out", "D:\\cache"],
      readOnlyPaths: [],
    });
    expect(rules.readwritePaths).toEqual(["C:\\work", "D:\\cache"]);
  });

  it("refuses contradictory paths and whole writable drives", () => {
    expect(() =>
      resolveMxcRules({ readWritePaths: ["C:\\work"], readOnlyPaths: ["c:\\WORK"] }),
    ).toThrow("cannot be both writable and read-only");
    expect(() => resolveMxcRules({ readWritePaths: ["D:\\"], readOnlyPaths: [] })).toThrow(
      "cannot make the whole drive 'D:\\' writable",
    );
  });
});

describe("mxc request", () => {
  const request = {
    commandLine: "C:\\node.exe -v",
    cwd: "C:\\work",
    env: { PATH: "C:\\bin", KEY: "värde" },
    readwritePaths: ["C:\\work"],
    readonlyPaths: ["C:\\"],
  };

  it("passes the policy and the command's environment", () => {
    const config = decode(encodeMxcRequest({ ...request, allowNetwork: false }));
    expect(config.containment).toBe("processcontainer");
    expect(config.process).toEqual({
      commandLine: "C:\\node.exe -v",
      cwd: "C:\\work",
      env: ["PATH=C:\\bin", "KEY=värde"],
    });
    expect(config.filesystem).toEqual({ readwritePaths: ["C:\\work"], readonlyPaths: ["C:\\"] });
    expect(config.network).toEqual({
      egress: { default: "deny" },
      ingress: { default: "deny", hostLoopback: "deny" },
    });
  });

  it("allows the network only when asked", () => {
    const config = decode(encodeMxcRequest({ ...request, allowNetwork: true }));
    expect(config.network).toEqual({
      egress: { default: "allow" },
      ingress: { default: "allow", hostLoopback: "allow" },
    });
  });

  it("refuses a request that does not fit in an environment variable", () => {
    expect(() =>
      encodeMxcRequest({ ...request, env: { BIG: "x".repeat(30000) }, allowNetwork: false }),
    ).toThrow("too large for mxc isolation");
  });

  it("adds only the base Windows variables from the host", () => {
    expect(
      buildMxcEnv(
        { Path: "C:\\bin", TOKEN: "given" },
        { Path: "C:\\host", SystemRoot: "C:\\Windows", HOST_SECRET: "dummy" },
      ),
    ).toEqual({ PATH: "C:\\bin", SYSTEMROOT: "C:\\Windows", TOKEN: "given" });
  });

  it.each([
    ["plain", "plain"],
    ["", '""'],
    ["a b", '"a b"'],
    ["C:\\a b\\", '"C:\\a b\\\\"'],
    ['say "hi"', '"say \\"hi\\""'],
    ['back\\"slash', '"back\\\\\\"slash"'],
  ])("quotes %j", (value, expected) => {
    expect(quoteWindowsArgument(value)).toBe(expected);
  });
});

describe("mxc availability", () => {
  it("accepts only the fully enforced tier", () => {
    expect(() => assertMxcProbe('{"tier":"base-container"}')).not.toThrow();
    expect(() => assertMxcProbe('{"tier":"appcontainer-dacl"}')).toThrow(
      "needs Windows 11 build 26100.9278",
    );
    expect(() => assertMxcProbe("null")).toThrow("needs Windows 11 build 26100.9278");
    expect(() => assertMxcProbe("not json")).toThrow("returned no valid JSON");
  });

  it("is never detected automatically", async () => {
    expect(await detectLocalSandboxIsolation()).not.toBe("mxc");
  });

  it.skipIf(isWindows)("throws on other systems", async () => {
    const sandbox = new LocalSandbox({ isolation: { provider: "mxc" } });
    await expect(sandbox.execute({ command: "echo", args: ["test"] })).rejects.toThrow(
      "mxc isolation is only supported on Windows",
    );
  });
});

describe.runIf(isWindows)("LocalSandbox mxc isolation on Windows", () => {
  let baseDir: string;
  let rootDir: string;

  beforeEach(async () => {
    baseDir = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "voltagent-mxc-")));
    rootDir = path.join(baseDir, "work space");
    await fs.mkdir(rootDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fs.rm(baseDir, { recursive: true, force: true });
  });

  const run = (script: string, isolation: LocalSandboxIsolationOptions = {}) =>
    new LocalSandbox({ rootDir, isolation: { provider: "mxc", ...isolation } }).execute({
      command: "cmd",
      args: ["/d", "/c", script],
    });

  describe("without a usable MXC", () => {
    const writeMarker = "echo ran> marker.txt";

    afterEach(async () => {
      expect(await fs.readdir(rootDir)).not.toContain("marker.txt");
    });

    it("does not run the command when wxc-exec.exe is missing", async () => {
      vi.stubEnv("MXC_BIN_DIR", "");
      vi.stubEnv("PATH", path.join(process.env.SystemRoot ?? "C:\\Windows", "System32"));
      await expect(run(writeMarker)).rejects.toThrow("mxc isolation needs wxc-exec.exe");
    });

    it("does not run the command when the probe fails", async () => {
      const arch = process.arch === "arm64" ? "arm64" : "x64";
      await fs.mkdir(path.join(baseDir, "bin", arch), { recursive: true });
      await fs.writeFile(path.join(baseDir, "bin", arch, "wxc-exec.exe"), "not a program");
      vi.stubEnv("MXC_BIN_DIR", path.join(baseDir, "bin"));
      await expect(run(writeMarker)).rejects.toThrow("mxc isolation is unavailable");
    });

    it("does not use a wxc-exec.exe that commands could replace", async () => {
      await fs.writeFile(path.join(rootDir, "wxc-exec.exe"), "not a program");
      vi.stubEnv("MXC_BIN_DIR", "");
      vi.stubEnv("PATH", rootDir);
      await expect(run(writeMarker)).rejects.toThrow("commands could replace it");
    });

    it("refuses options that MXC cannot apply", async () => {
      for (const option of [
        { profile: "(version 1)" },
        { seatbeltProfilePath: "profile.sb" },
        { bwrapArgs: ["--unshare-ipc"] },
      ]) {
        await expect(run(writeMarker, option)).rejects.toThrow("does not support profile");
      }
    });

    it("points users of the other providers to mxc", async () => {
      await expect(run(writeMarker, { provider: "bwrap" })).rejects.toThrow(
        /only supported on Linux\. On Windows, use the separate, opt-in "mxc" provider \(it sends telemetry/,
      );
    });
  });

  describe.runIf(findMxc())("with MXC installed", { timeout: 30000 }, () => {
    it("runs normal work in the workspace and returns its result", async () => {
      const sandbox = new LocalSandbox({ rootDir, isolation: { provider: "mxc" } });
      const result = await sandbox.execute({
        command: "node",
        args: [
          "-e",
          "process.stdin.on('data', (d) => { require('fs').writeFileSync('out.txt', d); console.log(process.argv[1], process.env.GIVEN); process.exitCode = 7; })",
          'a "b" c\\',
        ],
        env: { GIVEN: "yes" },
        stdin: "from stdin",
      });
      expect(result.stdout.trim()).toBe('a "b" c\\ yes');
      expect(result.exitCode).toBe(7);
      expect(await fs.readFile(path.join(rootDir, "out.txt"), "utf-8")).toBe("from stdin");
    });

    it("keeps files outside the writable paths unchanged", async () => {
      const outside = path.join(baseDir, "outside.txt");
      const extra = path.join(baseDir, "extra");
      await fs.writeFile(outside, "original");
      await fs.mkdir(extra);
      const result = await run("echo changed> ..\\outside.txt & echo ok> ..\\extra\\a.txt", {
        readWritePaths: [extra],
      });
      expect(result.stderr).toContain("Access is denied");
      expect(await fs.readFile(outside, "utf-8")).toBe("original");
      expect(await fs.readFile(path.join(extra, "a.txt"), "utf-8")).toContain("ok");
    });

    it("limits reads when readable paths are listed", async () => {
      const readable = path.join(baseDir, "readable");
      const hidden = path.join(baseDir, "hidden.txt");
      await fs.mkdir(readable);
      await fs.writeFile(path.join(readable, "a.txt"), "readable-text");
      await fs.writeFile(hidden, "hidden-text");
      const script = "type ..\\readable\\a.txt & type ..\\hidden.txt";

      const open = await run(script);
      expect(open.stdout).toContain("hidden-text");

      const limited = await run(script, { readOnlyPaths: [readable] });
      expect(limited.stdout).toContain("readable-text");
      expect(limited.stdout).not.toContain("hidden-text");
    });

    it("starts common tools with allowSystemBinaries", async () => {
      const sandbox = new LocalSandbox({
        rootDir,
        isolation: { provider: "mxc", allowSystemBinaries: true },
      });
      const result = await sandbox.execute({
        command: "powershell",
        args: ["-NoProfile", "-Command", "Write-Output ready"],
      });
      expect(result.stdout.trim()).toBe("ready");
    });

    it("keeps a read-only folder in the workspace unchanged", async () => {
      const config = path.join(rootDir, "config");
      await fs.mkdir(config);
      await fs.writeFile(path.join(config, "a.json"), "original");
      await run("echo changed> config\\a.json & ren config moved", {
        readOnlyPaths: ["config"],
        allowSystemBinaries: true,
      });
      expect(await fs.readFile(path.join(config, "a.json"), "utf-8")).toBe("original");
    });

    it("refuses to run when renaming a folder could expose a read-only file", async () => {
      const config = path.join(rootDir, "app", "config");
      await fs.mkdir(config, { recursive: true });
      await expect(run("echo ran> marker.txt", { readOnlyPaths: ["app\\config"] })).rejects.toThrow(
        "because commands could rename",
      );
      expect(await fs.readdir(rootDir)).toEqual(["app"]);
    });

    it("refuses a writable folder that is a link", async () => {
      const target = path.join(baseDir, "target");
      const link = path.join(baseDir, "link");
      await fs.mkdir(target);
      await fs.symlink(target, link, "junction");
      await expect(run("echo ok", { readWritePaths: [link] })).rejects.toThrow("it is a link");
    });

    it("blocks the network unless allowNetwork is set", async () => {
      const server = http.createServer((_req, res) => res.end("reached"));
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      const { port } = server.address() as AddressInfo;
      const script = `curl -s -m 5 http://127.0.0.1:${port}`;
      try {
        expect((await run(script)).stdout).not.toContain("reached");
        expect((await run(script, { allowNetwork: true })).stdout).toContain("reached");
      } finally {
        server.close();
      }
    });

    it("stops the command on timeout", async () => {
      const sandbox = new LocalSandbox({ rootDir, isolation: { provider: "mxc" } });
      const result = await sandbox.execute({
        command: "node",
        args: ["-e", "setTimeout(() => require('fs').writeFileSync('late.txt', ''), 4000)"],
        timeoutMs: 1500,
      });
      expect(result.timedOut).toBe(true);
      await new Promise((resolve) => setTimeout(resolve, 3500));
      expect(await fs.readdir(rootDir)).toEqual([]);
    });

    it("throws for a missing command or working directory", async () => {
      const sandbox = new LocalSandbox({ rootDir, isolation: { provider: "mxc" } });
      await expect(sandbox.execute({ command: "no-such-command" })).rejects.toThrow(
        "was not found",
      );
      await expect(sandbox.execute({ command: "cmd", cwd: "missing" })).rejects.toThrow("ENOENT");
    });
  });
});
