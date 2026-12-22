import { spawnSync } from "node:child_process";
import { promises as fs, constants as fsConstants } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalSandbox, buildBwrapArgs, detectLocalSandboxIsolation } from "./local";

const runNodeScript = async (sandbox: LocalSandbox, script: string) => {
  return await sandbox.execute({
    command: process.execPath,
    args: ["-e", script],
  });
};

const pathExists = async (target: string): Promise<boolean> => {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
};

const waitForRemoval = async (target: string): Promise<void> => {
  for (let i = 0; i < 20; i += 1) {
    if (!(await pathExists(target))) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
};

describe("LocalSandbox defaults", () => {
  const originalSecret = process.env.VOLTAGENT_TEST_SECRET;

  beforeEach(() => {
    process.env.VOLTAGENT_TEST_SECRET = "secret-value";
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      process.env.VOLTAGENT_TEST_SECRET = undefined;
    } else {
      process.env.VOLTAGENT_TEST_SECRET = originalSecret;
    }
  });

  it("passes only PATH by default", async () => {
    const sandbox = new LocalSandbox();
    const result = await runNodeScript(
      sandbox,
      [
        "console.log(process.env.VOLTAGENT_TEST_SECRET ?? 'missing')",
        "console.log(process.env.PATH ? 'path' : 'no-path')",
      ].join(";"),
    );

    const [secretLine, pathLine] = result.stdout
      .trim()
      .split("\n")
      .map((line) => line.trim());
    expect(secretLine).toBe("missing");
    expect(pathLine).toBe("path");
  });

  it("passes full env when inheritProcessEnv is true", async () => {
    const sandbox = new LocalSandbox({ inheritProcessEnv: true });
    const result = await runNodeScript(
      sandbox,
      [
        "console.log(process.env.VOLTAGENT_TEST_SECRET ?? 'missing')",
        "console.log(process.env.PATH ? 'path' : 'no-path')",
      ].join(";"),
    );

    const [secretLine, pathLine] = result.stdout
      .trim()
      .split("\n")
      .map((line) => line.trim());
    expect(secretLine).toBe("secret-value");
    expect(pathLine).toBe("path");
  });
});

describe("LocalSandbox cleanupOnDestroy", () => {
  const originalCwd = process.cwd();

  afterEach(() => {
    process.chdir(originalCwd);
  });

  it("cleans the auto-created root directory on destroy", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "voltagent-sandbox-"));
    process.chdir(tempDir);

    const sandbox = new LocalSandbox({ cleanupOnDestroy: true });
    await runNodeScript(sandbox, "console.log('ready')");

    const rootDir = path.join(tempDir, ".sandbox");
    expect(await pathExists(rootDir)).toBe(true);

    sandbox.destroy();
    await waitForRemoval(rootDir);
    expect(await pathExists(rootDir)).toBe(false);

    await fs.rm(tempDir, { recursive: true, force: true });
  });
});

describe("LocalSandbox command normalization", () => {
  it("tokenizes full command lines passed via command", async () => {
    const sandbox = new LocalSandbox();
    const commandLine = `${process.execPath} -e "console.log('normalized')"`;
    const result = await sandbox.execute({
      command: commandLine,
    });

    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toBe("normalized");
  });
});

describe("LocalSandbox isolation helpers", () => {
  const originalPath = process.env.PATH;

  afterEach(() => {
    if (originalPath === undefined) {
      process.env.PATH = undefined;
    } else {
      process.env.PATH = originalPath;
    }
  });

  it("detects none when PATH is empty", async () => {
    process.env.PATH = "";
    const result = await detectLocalSandboxIsolation();
    expect(result).toBe("none");
  });

  it("throws for unsupported bwrap on non-linux", async () => {
    if (process.platform === "linux") {
      return;
    }
    const sandbox = new LocalSandbox({
      isolation: { provider: "bwrap" },
    });

    await expect(
      sandbox.execute({
        command: "echo",
        args: ["test"],
      }),
    ).rejects.toThrow("bwrap isolation is only supported on Linux");
  });

  it("throws for unsupported sandbox-exec on non-darwin", async () => {
    if (process.platform === "darwin") {
      return;
    }
    const sandbox = new LocalSandbox({
      isolation: { provider: "sandbox-exec" },
    });

    await expect(
      sandbox.execute({
        command: "echo",
        args: ["test"],
      }),
    ).rejects.toThrow("sandbox-exec isolation is only supported on macOS");
  });
});

const canRunBwrap = (): boolean => {
  if (process.platform !== "linux") {
    return false;
  }
  const probe = spawnSync(
    "bwrap",
    [
      "--die-with-parent",
      "--unshare-user",
      "--unshare-pid",
      "--ro-bind",
      "/",
      "/",
      "--proc",
      "/proc",
      "--dev",
      "/dev",
      "--",
      "true",
    ],
    { stdio: "ignore" },
  );
  return probe.status === 0;
};

describe("LocalSandbox bwrap argument order", () => {
  it("mounts /proc and /dev after root and workspace binds and keeps --unshare-net after custom bwrapArgs", () => {
    const rootDir = path.resolve("/sandbox-root");
    const args = buildBwrapArgs({
      command: "node",
      args: ["-e", "console.log('ok')"],
      rootDir,
      isolation: {
        provider: "bwrap",
        allowNetwork: false,
        bwrapArgs: ["--tmpfs", "/tmp"],
      },
    });

    expect(args.slice(0, 3)).toEqual(["--die-with-parent", "--unshare-user", "--unshare-pid"]);

    const roRootIdx = args.indexOf("--ro-bind");
    const rwBindIdx = args.indexOf("--bind");
    const procIdx = args.indexOf("--proc");
    const devIdx = args.indexOf("--dev");
    const tmpfsIdx = args.indexOf("--tmpfs");
    const unshareNetIdx = args.indexOf("--unshare-net");
    const sepIdx = args.indexOf("--");

    expect(roRootIdx).toBeGreaterThanOrEqual(0);
    expect(args.slice(roRootIdx, roRootIdx + 3)).toEqual(["--ro-bind", "/", "/"]);
    expect(rwBindIdx).toBeGreaterThan(roRootIdx);
    expect(args.slice(rwBindIdx, rwBindIdx + 3)).toEqual(["--bind", rootDir, rootDir]);
    expect(procIdx).toBeGreaterThan(rwBindIdx);
    expect(args.slice(procIdx, procIdx + 2)).toEqual(["--proc", "/proc"]);
    expect(devIdx).toBeGreaterThan(procIdx);
    expect(args.slice(devIdx, devIdx + 2)).toEqual(["--dev", "/dev"]);
    expect(tmpfsIdx).toBeGreaterThan(devIdx);
    expect(args.slice(tmpfsIdx, tmpfsIdx + 2)).toEqual(["--tmpfs", "/tmp"]);
    expect(unshareNetIdx).toBe(tmpfsIdx + 2);
    expect(sepIdx).toBe(unshareNetIdx + 1);
    expect(args.slice(sepIdx + 1)).toEqual(["node", "-e", "console.log('ok')"]);
  });

  it("places explicit readOnlyPaths and readWritePaths before /proc, /dev, and custom bwrapArgs when allowNetwork is true", () => {
    const rootDir = path.resolve("/sandbox-root");
    const roDir = path.resolve("/readonly-dir");
    const rwDir = path.resolve("/writable-dir");
    const args = buildBwrapArgs({
      command: "echo",
      args: ["hello"],
      rootDir,
      isolation: {
        provider: "bwrap",
        allowNetwork: true,
        readOnlyPaths: [roDir],
        readWritePaths: [rwDir],
        bwrapArgs: ["--ro-bind", "/etc/hosts", "/etc/hosts"],
      },
    });

    expect(args).not.toContain("--unshare-net");
    expect(args).toEqual([
      "--die-with-parent",
      "--unshare-user",
      "--unshare-pid",
      "--ro-bind",
      roDir,
      roDir,
      "--bind",
      rwDir,
      rwDir,
      "--bind",
      rootDir,
      rootDir,
      "--proc",
      "/proc",
      "--dev",
      "/dev",
      "--ro-bind",
      "/etc/hosts",
      "/etc/hosts",
      "--",
      "echo",
      "hello",
    ]);
  });

  it("enforces --unshare-net after custom bwrapArgs containing --share-net when allowNetwork is false", () => {
    const rootDir = path.resolve("/sandbox-root");
    const args = buildBwrapArgs({
      command: "echo",
      args: ["net-check"],
      rootDir,
      isolation: {
        provider: "bwrap",
        allowNetwork: false,
        bwrapArgs: ["--tmpfs", "/tmp", "--share-net"],
      },
    });

    const shareNetIdx = args.indexOf("--share-net");
    const unshareNetIdx = args.indexOf("--unshare-net");
    const sepIdx = args.indexOf("--");

    expect(shareNetIdx).toBeGreaterThan(args.indexOf("--dev"));
    expect(unshareNetIdx).toBe(shareNetIdx + 1);
    expect(sepIdx).toBe(unshareNetIdx + 1);
  });

  it("defers /proc/ and /dev/ subpath mounts after --proc/--dev while keeping /dev-other and exact /proc or /dev before them", (ctx) => {
    if (path.sep !== "/") {
      ctx.skip();
      return;
    }

    const args = buildBwrapArgs({
      command: "echo",
      args: ["dev-subpaths"],
      rootDir: "/sandbox-root",
      isolation: {
        provider: "bwrap",
        allowNetwork: true,
        readOnlyPaths: [
          "/readonly-dir",
          "/dev-other",
          "/dev",
          "/proc",
          "/dev/shm/ro-cache",
          "/proc/cpuinfo",
        ],
        readWritePaths: ["/dev-other-rw", "/dev/shm/rw-cache", "/proc/sys/custom"],
        bwrapArgs: ["--tmpfs", "/tmp"],
      },
    });

    expect(args).toEqual([
      "--die-with-parent",
      "--unshare-user",
      "--unshare-pid",
      "--ro-bind",
      "/readonly-dir",
      "/readonly-dir",
      "--ro-bind",
      "/dev-other",
      "/dev-other",
      "--ro-bind",
      "/dev",
      "/dev",
      "--ro-bind",
      "/proc",
      "/proc",
      "--bind",
      "/dev-other-rw",
      "/dev-other-rw",
      "--bind",
      "/sandbox-root",
      "/sandbox-root",
      "--proc",
      "/proc",
      "--dev",
      "/dev",
      "--ro-bind",
      "/dev/shm/ro-cache",
      "/dev/shm/ro-cache",
      "--ro-bind",
      "/proc/cpuinfo",
      "/proc/cpuinfo",
      "--bind",
      "/dev/shm/rw-cache",
      "/dev/shm/rw-cache",
      "--bind",
      "/proc/sys/custom",
      "/proc/sys/custom",
      "--tmpfs",
      "/tmp",
      "--",
      "echo",
      "dev-subpaths",
    ]);
  });
});

describe("LocalSandbox bwrap Linux integration", () => {
  it("isolates /proc and /dev while keeping host paths outside rootDir non-writable", async (ctx) => {
    if (!canRunBwrap()) {
      ctx.skip();
      return;
    }

    const homeDir = path.resolve(os.homedir());
    const baseParent = homeDir === "/tmp" || homeDir.startsWith("/tmp/") ? process.cwd() : homeDir;
    let baseDir: string | undefined;

    try {
      baseDir = await fs.mkdtemp(path.join(baseParent, ".voltagent-bwrap-test-"));
      const rootDir = path.join(baseDir, "workspace");
      const outsideFile = path.join(baseDir, "outside.txt");
      await fs.mkdir(rootDir, { recursive: true });
      await fs.writeFile(outsideFile, "outside-original");

      const sandbox = new LocalSandbox({
        rootDir,
        isolation: { provider: "bwrap", allowNetwork: false },
      });

      const script = [
        "const fs = require('node:fs');",
        "const path = require('node:path');",
        "fs.writeFileSync('/dev/null', 'ok');",
        "const initComm = fs.readFileSync('/proc/1/comm', 'utf-8').trim();",
        "const pids = fs.readdirSync('/proc').filter((entry) => /^[0-9]+$/.test(entry));",
        "const insideFile = path.join(process.cwd(), 'inside.txt');",
        "fs.writeFileSync(insideFile, 'inside-ok');",
        "let outsideError = 'UNEXPECTED_WRITE';",
        "try {",
        `  fs.writeFileSync(${JSON.stringify(outsideFile)}, 'tampered');`,
        "} catch (err) {",
        "  outsideError = err.code ?? String(err);",
        "}",
        "console.log(JSON.stringify({ initComm, pidCount: pids.length, devNull: 'ok', insideText: fs.readFileSync(insideFile, 'utf-8'), outsideError }));",
      ].join("\n");

      const result = await runNodeScript(sandbox, script);
      expect(result.exitCode).toBe(0);

      const parsed = JSON.parse(result.stdout.trim()) as {
        initComm: string;
        pidCount: number;
        devNull: string;
        insideText: string;
        outsideError: string;
      };
      expect(parsed.devNull).toBe("ok");
      expect(["bwrap", "node"]).toContain(parsed.initComm);
      expect(parsed.pidCount).toBeGreaterThan(0);
      expect(parsed.pidCount).toBeLessThan(10);
      expect(parsed.insideText).toBe("inside-ok");
      expect(["EROFS", "EACCES"]).toContain(parsed.outsideError);
      expect(await fs.readFile(outsideFile, "utf-8")).toBe("outside-original");
    } finally {
      if (baseDir) {
        await fs.rm(baseDir, { recursive: true, force: true });
      }
    }
  });

  it("applies custom bwrapArgs such as --tmpfs /tmp without being masked by root bind and still isolates network when allowNetwork is false", async (ctx) => {
    if (!canRunBwrap()) {
      ctx.skip();
      return;
    }

    const homeDir = path.resolve(os.homedir());
    const baseParent = homeDir === "/tmp" || homeDir.startsWith("/tmp/") ? process.cwd() : homeDir;
    let baseDir: string | undefined;
    let markerPath: string | undefined;

    try {
      baseDir = await fs.mkdtemp(path.join(baseParent, ".voltagent-bwrap-tmpfs-test-"));
      const rootDir = path.join(baseDir, "workspace");
      await fs.mkdir(rootDir, { recursive: true });
      const markerName = `voltagent-bwrap-${Date.now()}-${Math.random().toString(16).slice(2)}.txt`;
      markerPath = path.join("/tmp", markerName);
      const hostNetNs = await fs.readlink("/proc/self/ns/net");

      const sandbox = new LocalSandbox({
        rootDir,
        isolation: {
          provider: "bwrap",
          allowNetwork: false,
          bwrapArgs: ["--tmpfs", "/tmp", "--share-net"],
        },
      });

      const script = [
        "const fs = require('node:fs');",
        `fs.writeFileSync(${JSON.stringify(markerPath)}, 'tmpfs-ok');`,
        "const netNs = fs.readlinkSync('/proc/self/ns/net');",
        `console.log(JSON.stringify({ tmpfsText: fs.readFileSync(${JSON.stringify(markerPath)}, 'utf-8'), netNs }));`,
      ].join("\n");

      const result = await runNodeScript(sandbox, script);
      expect(result.exitCode).toBe(0);
      const parsed = JSON.parse(result.stdout.trim()) as { tmpfsText: string; netNs: string };
      expect(parsed.tmpfsText).toBe("tmpfs-ok");
      expect(parsed.netNs).not.toBe(hostNetNs);
      expect(await pathExists(markerPath)).toBe(false);
    } finally {
      await Promise.all([
        markerPath ? fs.rm(markerPath, { force: true }) : Promise.resolve(),
        baseDir ? fs.rm(baseDir, { recursive: true, force: true }) : Promise.resolve(),
      ]);
    }
  });

  it("preserves explicit /dev subpath mounts after --dev /dev in real bwrap runs", async (ctx) => {
    if (!canRunBwrap()) {
      ctx.skip();
      return;
    }

    let shmRootWritable = false;
    try {
      await fs.access("/dev/shm", fsConstants.W_OK);
      shmRootWritable = true;
    } catch {
      shmRootWritable = false;
    }
    if (!shmRootWritable) {
      ctx.skip();
      return;
    }

    const homeDir = path.resolve(os.homedir());
    const baseParent = homeDir === "/tmp" || homeDir.startsWith("/tmp/") ? process.cwd() : homeDir;
    let baseDir: string | undefined;
    let shmCacheDir: string | undefined;

    try {
      baseDir = await fs.mkdtemp(path.join(baseParent, ".voltagent-bwrap-devsub-ws-"));
      const rootDir = path.join(baseDir, "workspace");
      shmCacheDir = await fs.mkdtemp("/dev/shm/.voltagent-bwrap-devsub-cache-");
      const inputFile = path.join(shmCacheDir, "input.txt");
      const outputFile = path.join(shmCacheDir, "output.txt");
      await fs.mkdir(rootDir, { recursive: true });
      await fs.writeFile(inputFile, "dev-shm-cache-ok");

      const sandbox = new LocalSandbox({
        rootDir,
        isolation: {
          provider: "bwrap",
          allowNetwork: false,
          readWritePaths: [shmCacheDir],
        },
      });

      const script = [
        "const fs = require('node:fs');",
        "fs.writeFileSync('/dev/null', 'ok');",
        `const text = fs.readFileSync(${JSON.stringify(inputFile)}, 'utf-8');`,
        `fs.writeFileSync(${JSON.stringify(outputFile)}, text + '-written');`,
        "console.log(text);",
      ].join("\n");

      const result = await runNodeScript(sandbox, script);
      expect(result.exitCode).toBe(0);
      expect(result.stdout.trim()).toBe("dev-shm-cache-ok");
      expect(await fs.readFile(outputFile, "utf-8")).toBe("dev-shm-cache-ok-written");
    } finally {
      await Promise.all([
        shmCacheDir ? fs.rm(shmCacheDir, { recursive: true, force: true }) : Promise.resolve(),
        baseDir ? fs.rm(baseDir, { recursive: true, force: true }) : Promise.resolve(),
      ]);
    }
  });
});
