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
  findWxcExec,
  quoteWindowsArgument,
  resolveMxcRules,
} from "./mxc";

const isWindows = process.platform === "win32";

// Skips only without MXC or on an older Windows. A broken lookup or probe fails instead.
const hasMxc = async (): Promise<boolean> => {
  const executable = await findWxcExec().catch((error) => {
    if (process.env.MXC_BIN_DIR) {
      throw error;
    }
  });
  if (!executable) {
    return false;
  }
  const probe = execFileSync(executable, ["--probe"], { encoding: "utf-8", timeout: 30000 });
  try {
    assertMxcProbe(probe);
    return true;
  } catch (error) {
    if (String(error).includes("needs Windows 11")) {
      return false;
    }
    throw error;
  }
};
const mxcAvailable = isWindows && (await hasMxc());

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
      buildMxcEnv([{ Path: "C:\\bin", TOKEN: "given" }], {
        Path: "C:\\host",
        SystemRoot: "C:\\Windows",
        HOST_SECRET: "dummy",
      }),
    ).toEqual({ PATH: "C:\\bin", SYSTEMROOT: "C:\\Windows", TOKEN: "given" });
  });

  it("prefers the value of a single call when names differ only by case", () => {
    const layers = [{ PATH: "C:\\base" }, { Path: "C:\\sandbox" }, { PATH: "C:\\call" }];
    expect(buildMxcEnv(layers, {})).toEqual({ PATH: "C:\\call" });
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
    const arch = process.arch === "arm64" ? "arm64" : "x64";
    const writeMarker = "echo ran> marker.txt";

    afterEach(async () => {
      expect(await fs.readdir(rootDir)).not.toContain("marker.txt");
    });

    it("does not run the command when wxc-exec.exe is missing", async () => {
      vi.stubEnv("MXC_BIN_DIR", "");
      vi.stubEnv("PATH", path.join(process.env.SystemRoot ?? "C:\\Windows", "System32"));
      await expect(run(writeMarker)).rejects.toThrow("mxc isolation needs wxc-exec.exe");
    });

    it("does not use a wxc-exec.exe on PATH", async () => {
      await fs.writeFile(path.join(baseDir, "wxc-exec.exe"), "not a program");
      vi.stubEnv("MXC_BIN_DIR", "");
      vi.stubEnv("PATH", baseDir);
      await expect(findWxcExec()).rejects.toThrow("set MXC_BIN_DIR");
    });

    it("does not run the command when the probe fails", async () => {
      await fs.mkdir(path.join(baseDir, "bin", arch), { recursive: true });
      await fs.writeFile(path.join(baseDir, "bin", arch, "wxc-exec.exe"), "not a program");
      vi.stubEnv("MXC_BIN_DIR", path.join(baseDir, "bin"));
      await expect(run(writeMarker)).rejects.toThrow("mxc isolation is unavailable");
    });

    it("does not use a wxc-exec.exe that commands could replace", async () => {
      await fs.mkdir(path.join(rootDir, arch));
      await fs.writeFile(path.join(rootDir, arch, "wxc-exec.exe"), "not a program");
      vi.stubEnv("MXC_BIN_DIR", rootDir);
      await expect(run(writeMarker)).rejects.toThrow("commands could replace it");
    });

    it("does not use a wxc-exec.exe behind a link that commands could replace", async () => {
      const folder = path.join(baseDir, "mxc");
      await fs.mkdir(path.join(folder, arch), { recursive: true });
      await fs.writeFile(path.join(folder, arch, "wxc-exec.exe"), "not a program");
      await fs.symlink(folder, path.join(rootDir, "bin"), "junction");
      await fs.symlink(path.join(rootDir, "bin"), path.join(baseDir, "indirect"), "junction");
      for (const entry of [path.join(rootDir, "bin"), path.join(baseDir, "indirect")]) {
        vi.stubEnv("MXC_BIN_DIR", entry);
        await expect(run(writeMarker)).rejects.toThrow("is a link in a writable folder");
      }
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

  describe.runIf(mxcAvailable)("with MXC installed", { timeout: 30000 }, () => {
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
      const isolation = { readOnlyPaths: ["config"], allowSystemBinaries: true };
      const result = await run(
        "echo changed> config\\a.json & ren config moved & echo done",
        isolation,
      );
      expect(result.stdout).toContain("done");

      // The writable root cannot be moved away from its rules either.
      const moved = path.join(baseDir, "moved");
      const rename = await new LocalSandbox({
        rootDir,
        isolation: { provider: "mxc", ...isolation },
      }).execute({
        command: "node",
        args: [
          "-e",
          "process.chdir('..'); try { require('fs').renameSync(process.argv[1], process.argv[2]); console.log('renamed') } catch (e) { console.log(e.code) }",
          rootDir,
          moved,
        ],
      });
      expect(rename.stdout.trim()).toMatch(/^(EPERM|EACCES)$/);
      // Nothing else was in the way: the same rename works outside MXC.
      await fs.rename(rootDir, moved);
      await fs.rename(moved, rootDir);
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

    it("does not make a folder outside writable when a folder in the workspace becomes a link", async () => {
      const outside = path.join(baseDir, "outside");
      await fs.mkdir(path.join(outside, "b"), { recursive: true });
      await fs.writeFile(path.join(outside, "b", "a.txt"), "original");
      await fs.mkdir(path.join(rootDir, "a", "b"), { recursive: true });
      const sandbox = new LocalSandbox({
        rootDir,
        isolation: { provider: "mxc", readWritePaths: ["a\\b"] },
      });
      const write = { command: "cmd", args: ["/d", "/c", "echo changed> ..\\outside\\b\\a.txt"] };
      expect((await sandbox.execute(write)).stderr).toContain("Access is denied");

      await fs.rm(path.join(rootDir, "a"), { recursive: true });
      await fs.symlink(outside, path.join(rootDir, "a"), "junction");
      await expect(sandbox.execute(write)).rejects.toThrow("is a link in a writable folder");
      expect(await fs.readFile(path.join(outside, "b", "a.txt"), "utf-8")).toBe("original");
    });

    it("does not make a folder outside readable through a link in the workspace", async () => {
      const outside = path.join(baseDir, "outside");
      await fs.mkdir(outside);
      await fs.writeFile(path.join(outside, "a.txt"), "hidden-text");
      await fs.symlink(outside, path.join(rootDir, "docs"), "junction");
      await expect(run("type ..\\outside\\a.txt", { readOnlyPaths: ["docs"] })).rejects.toThrow(
        "is a link in a writable folder",
      );
    });

    it("still works below a link that commands cannot change", async () => {
      const link = path.join(baseDir, "link");
      await fs.symlink(baseDir, link, "junction");
      await fs.mkdir(path.join(rootDir, "config"));
      const sandbox = new LocalSandbox({
        rootDir: path.join(link, path.basename(rootDir)),
        isolation: { provider: "mxc", readOnlyPaths: ["config"] },
      });
      const result = await sandbox.execute({ command: "cmd", args: ["/d", "/c", "echo ok"] });
      expect(result.stdout.trim()).toBe("ok");
    });

    it("throws when MXC cannot start the command, but not when the command fails", async () => {
      await fs.writeFile(path.join(rootDir, "broken.exe"), "not a program");
      const sandbox = new LocalSandbox({ rootDir, isolation: { provider: "mxc" } });
      await expect(sandbox.execute({ command: ".\\broken.exe" })).rejects.toThrow(
        "MXC could not run the command",
      );

      const lookalike = '{"error":{"code":"backend_error"}}';
      const result = await sandbox.execute({
        command: "node",
        args: ["-e", "console.error(process.argv[1]); process.exit(-1)", lookalike],
      });
      expect(result.stderr).toContain(lookalike);
      expect(result.exitCode).toBe(4294967295);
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
        args: [
          "-e",
          "const w = (f) => require('fs').writeFileSync(f, ''); w('early.txt'); setTimeout(() => w('late.txt'), 5000)",
        ],
        timeoutMs: 3000,
      });
      expect(result.timedOut).toBe(true);
      await new Promise((resolve) => setTimeout(resolve, 4000));
      expect(await fs.readdir(rootDir)).toEqual(["early.txt"]);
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
