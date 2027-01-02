import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import { win32 as path } from "node:path";
import { promisify } from "node:util";
import { safeStringify } from "@voltagent/internal";
import type { LocalSandboxIsolationOptions } from "./local";
import type { WorkspaceSandboxResult } from "./types";

const MXC_DOCS_URL = "https://voltagent.dev/docs/workspaces/sandbox/#windows-mxc";
const MXC_REQUIRED_TIER = "base-container";
const MXC_PROBE_TIMEOUT_MS = 30000;
// Windows' limit for the value of one environment variable.
const MXC_MAX_CONFIG_LENGTH = 32766;
// MXC writes this record only to its log file, and only when the command itself has exited.
const MXC_PROCESS_EXITED = /^\[\d+\] \{"event":"mxc\.ProcessExited",/m;

// Variables Node.js always passes to a child process on Windows, plus LOCALAPPDATA,
// which MXC requires and replaces with a private folder.
const WINDOWS_BASE_ENV = [
  "HOMEDRIVE",
  "HOMEPATH",
  "LOCALAPPDATA",
  "LOGONSERVER",
  "PATH",
  "SYSTEMDRIVE",
  "SYSTEMROOT",
  "TEMP",
  "USERDOMAIN",
  "USERNAME",
  "USERPROFILE",
  "WINDIR",
];

const execFileAsync = promisify(execFile);
const probedExecutables = new Set<string>();

export const getMxcHint = (): string =>
  process.platform === "win32"
    ? ` On Windows, use the separate, opt-in "mxc" provider (it sends telemetry, see ${MXC_DOCS_URL}).`
    : "";

const isWithin = (parent: string, candidate: string): boolean => {
  const relative = path.relative(parent, candidate);
  return relative !== ".." && !relative.startsWith("..\\") && !path.isAbsolute(relative);
};

const isDrivePath = (value: string): boolean => /^[a-z]:[\\/]/i.test(value);

const getAllDrives = (): string[] =>
  Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (letter) => `${letter}:\\`);

const getSystemPaths = (): string[] => [
  process.env.SystemRoot ?? "C:\\Windows",
  process.env.ProgramW6432 ?? process.env.ProgramFiles ?? "C:\\Program Files",
  process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)",
];

/**
 * Turns absolute, resolved paths into MXC rules, or throws when MXC cannot enforce them.
 * In MXC the nearest rule above a path decides, and a rule follows the path name.
 */
export const resolveMxcRules = (params: {
  readWritePaths: string[];
  readOnlyPaths: string[];
}): { readwritePaths: string[]; readonlyPaths: string[]; canWrite: (p: string) => boolean } => {
  const rules = new Map<string, boolean>();
  for (const entry of params.readWritePaths) {
    if (path.dirname(entry) === entry) {
      throw new Error(`mxc isolation cannot make the whole drive '${entry}' writable.`);
    }
    rules.set(entry.toLowerCase(), true);
  }
  for (const entry of params.readOnlyPaths) {
    if (rules.get(entry.toLowerCase())) {
      throw new Error(`mxc isolation: '${entry}' cannot be both writable and read-only.`);
    }
    rules.set(entry.toLowerCase(), false);
  }

  const canWrite = (target: string): boolean => {
    const rule = rules.get(target.toLowerCase());
    if (rule !== undefined) {
      return rule;
    }
    const parent = path.dirname(target);
    return parent !== target && canWrite(parent);
  };

  // A command can rename a writable folder inside a writable folder, which would move the
  // read-only path away from its rule.
  for (const entry of params.readOnlyPaths) {
    for (let folder = path.dirname(entry); canWrite(folder); folder = path.dirname(folder)) {
      if (canWrite(path.dirname(folder))) {
        throw new Error(
          `mxc isolation cannot keep '${entry}' read-only, because commands could rename '${folder}'. Move it directly under the writable folder, or make '${folder}' read-only.`,
        );
      }
    }
  }

  return {
    // A command could replace a writable folder inside another one with a link, and its own
    // rule would then open the target of that link. The outer rule covers it already.
    readwritePaths: [...new Set(params.readWritePaths)].filter(
      (entry) => !canWrite(path.dirname(entry)),
    ),
    readonlyPaths: params.readOnlyPaths,
    canWrite,
  };
};

/** Quotes one argument the way Node.js does for `spawn` on Windows. */
export const quoteWindowsArgument = (value: string): string => {
  if (value && !/[ \t"]/.test(value)) {
    return value;
  }
  return `"${value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, "$1$1")}"`;
};

export const buildMxcEnv = (
  envLayers: Record<string, string>[],
  hostEnv: Record<string, string | undefined>,
): Record<string, string> => {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(hostEnv)) {
    if (value !== undefined && WINDOWS_BASE_ENV.includes(key.toUpperCase())) {
      result[key.toUpperCase()] = value;
    }
  }
  // Names are case-insensitive on Windows, so the last value given wins.
  for (const [key, value] of envLayers.flatMap((layer) => Object.entries(layer))) {
    result[key.toUpperCase()] = value;
  }
  return result;
};

export const encodeMxcRequest = (params: {
  commandLine: string;
  cwd: string;
  env: Record<string, string>;
  readwritePaths: string[];
  readonlyPaths: string[];
  allowNetwork: boolean;
}): string => {
  const network = params.allowNetwork ? "allow" : "deny";
  const request = {
    version: "1.0.0",
    containment: "processcontainer",
    process: {
      commandLine: params.commandLine,
      cwd: params.cwd,
      env: Object.entries(params.env).map(([key, value]) => `${key}=${value}`),
    },
    filesystem: {
      readwritePaths: params.readwritePaths,
      readonlyPaths: params.readonlyPaths,
    },
    network: {
      egress: { default: network },
      ingress: { default: network, hostLoopback: network },
    },
    // PowerShell and Python do not start when the UI subsystem is disabled.
    ui: { disable: false, clipboard: "none", injection: false },
  };
  const encoded = Buffer.from(safeStringify(request), "utf-8").toString("base64");
  if (encoded.length > MXC_MAX_CONFIG_LENGTH) {
    throw new Error(
      "The command and its environment variables are too large for mxc isolation. Pass fewer or smaller ones.",
    );
  }
  return encoded;
};

export const assertMxcProbe = (output: string): void => {
  let tier: unknown;
  try {
    tier = JSON.parse(output)?.tier;
  } catch {
    throw new Error("mxc isolation is unavailable: 'wxc-exec.exe --probe' returned no valid JSON.");
  }
  if (tier !== MXC_REQUIRED_TIER) {
    throw new Error(
      `mxc isolation needs Windows 11 build 26100.9278, 26200.9278, 26300.9550, 28000.2804 or later. Install the latest Windows updates. See ${MXC_DOCS_URL}`,
    );
  }
};

const isFile = async (target: string): Promise<boolean> => {
  try {
    return (await fs.stat(target)).isFile();
  } catch {
    return false;
  }
};

const splitPath = (value: string | undefined): string[] =>
  (value ?? "")
    .split(";")
    .map((entry) => entry.trim().replace(/^"|"$/g, ""))
    .filter(isDrivePath);

/** Never looks on PATH, where any program that can write to one of the folders could put its own. */
export const findWxcExec = async (): Promise<string> => {
  const binDir = process.env.MXC_BIN_DIR?.trim();
  if (binDir && isDrivePath(binDir)) {
    const arch = process.arch === "arm64" ? "arm64" : "x64";
    const candidate = path.join(binDir, arch, "wxc-exec.exe");
    if (await isFile(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    `mxc isolation needs wxc-exec.exe. Install MXC on a path with a drive letter, then set MXC_BIN_DIR to the folder that contains x64 and arm64. See ${MXC_DOCS_URL}`,
  );
};

const probeWxcExec = async (executable: string): Promise<void> => {
  if (probedExecutables.has(executable)) {
    return;
  }
  let stdout: string;
  try {
    ({ stdout } = await execFileAsync(executable, ["--probe"], {
      cwd: path.dirname(executable),
      timeout: MXC_PROBE_TIMEOUT_MS,
      windowsHide: true,
    }));
  } catch (error) {
    throw new Error(
      `mxc isolation is unavailable: '${executable} --probe' failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  assertMxcProbe(stdout);
  probedExecutables.add(executable);
};

/** Resolves links and short names. A path that does not exist yet keeps its last parts. */
const resolveRealPath = async (target: string): Promise<string> => {
  try {
    return await fs.realpath(target);
  } catch (error) {
    const parent = path.dirname(target);
    if ((error as NodeJS.ErrnoException).code !== "ENOENT" || parent === target) {
      throw error;
    }
    return path.join(await resolveRealPath(parent), path.basename(target));
  }
};

const resolveWritablePath = async (target: string): Promise<string> => {
  // With Developer Mode on, a command can replace a writable folder with a link. Following it
  // would open the link's target to the next command.
  if (await isLink(target)) {
    throw new Error(
      `mxc isolation cannot make '${target}' writable, because it is a link. Use the real folder.`,
    );
  }
  return await resolveRealPath(target);
};

const isLink = async (target: string): Promise<boolean> => {
  try {
    return (await fs.lstat(target)).isSymbolicLink();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return false;
    }
    throw error;
  }
};

/** Commands can replace a link in a writable folder, and so choose which folder a rule opens. */
const assertNoReplaceableLink = async (target: string, writablePaths: string[]): Promise<void> => {
  for (let entry = target; path.dirname(entry) !== entry; entry = path.dirname(entry)) {
    if (!(await isLink(entry))) {
      continue;
    }
    const parent = await resolveRealPath(path.dirname(entry));
    if (writablePaths.some((writablePath) => isWithin(writablePath, parent))) {
      throw new Error(
        `mxc isolation cannot use '${target}', because '${entry}' is a link in a writable folder. Use the real folder.`,
      );
    }
    await assertNoReplaceableLink(path.resolve(parent, await fs.readlink(entry)), writablePaths);
  }
};

const resolveCommand = async (
  command: string,
  cwd: string,
  pathValue: string | undefined,
): Promise<string> => {
  const candidates = /[\\/:]/.test(command)
    ? [path.resolve(cwd, command)]
    : splitPath(pathValue).map((folder) => path.join(folder, command));
  for (const candidate of candidates.filter(isDrivePath)) {
    // Same as `spawn`: scripts such as npm.cmd need `cmd /c`.
    const names = path.extname(candidate) ? [candidate] : [];
    for (const name of [...names, `${candidate}.com`, `${candidate}.exe`]) {
      if (await isFile(name)) {
        return name;
      }
    }
  }
  throw new Error(
    `Command '${command}' was not found on a path with a drive letter. Run shell built-ins and .cmd files through 'cmd /c'.`,
  );
};

export const buildMxcCommand = async (params: {
  command: string;
  args: string[];
  cwd: string;
  envLayers: Record<string, string>[];
  rootDir: string;
  readWritePaths: string[];
  readOnlyPaths: string[];
  isolation: LocalSandboxIsolationOptions;
}): Promise<{
  command: string;
  args: string[];
  cwd: string;
  env: Record<string, string>;
  finish: (run: Promise<WorkspaceSandboxResult>) => Promise<WorkspaceSandboxResult>;
}> => {
  if (process.platform !== "win32") {
    throw new Error("mxc isolation is only supported on Windows.");
  }
  const { isolation } = params;
  if (isolation.profile || isolation.seatbeltProfilePath || isolation.bwrapArgs?.length) {
    throw new Error("mxc isolation does not support profile, seatbeltProfilePath or bwrapArgs.");
  }

  const launcher = await findWxcExec();
  const executable = await fs.realpath(launcher);
  const [rootDir, ...readWritePaths] = await Promise.all(
    [params.rootDir, ...params.readWritePaths].map(resolveWritablePath),
  );
  const readOnlyPaths = await Promise.all(params.readOnlyPaths.map(resolveRealPath));
  // The launcher starts outside the sandbox, so commands must not choose which file it is.
  for (const entry of [
    params.rootDir,
    ...params.readWritePaths,
    ...params.readOnlyPaths,
    launcher,
  ]) {
    await assertNoReplaceableLink(entry, [rootDir, ...readWritePaths]);
  }
  if (isolation.allowSystemBinaries) {
    readOnlyPaths.push(...getSystemPaths());
  }

  // Same default as the other providers: everything is readable unless paths are listed.
  const { canWrite, ...filesystem } = resolveMxcRules({
    readWritePaths: [rootDir, ...readWritePaths],
    readOnlyPaths: readOnlyPaths.length > 0 ? readOnlyPaths : getAllDrives(),
  });
  if (canWrite(executable)) {
    throw new Error(
      `mxc isolation cannot use '${executable}', because commands could replace it. Install MXC outside the writable folders.`,
    );
  }

  // MXC would start in System32 when the folder is missing.
  const cwd = await fs.realpath(params.cwd);
  if (!isWithin(rootDir, cwd)) {
    throw new Error(`cwd '${cwd}' is outside of sandbox root '${rootDir}'`);
  }

  await probeWxcExec(executable);

  const env = buildMxcEnv(params.envLayers, process.env);
  const command = await resolveCommand(params.command, cwd, env.PATH);
  const config = encodeMxcRequest({
    commandLine: [command, ...params.args].map(quoteWindowsArgument).join(" "),
    cwd,
    env,
    ...filesystem,
    allowNetwork: isolation.allowNetwork === true,
  });

  const logDir = await fs.mkdtemp(path.join(tmpdir(), "voltagent-mxc-log-"));
  const logFile = path.join(logDir, "mxc.log");

  return {
    command: executable,
    args: ["--config-env", "--log-file", logFile],
    // The launcher is not sandboxed: keep it out of the workspace and away from the command's env.
    cwd: path.dirname(executable),
    env: { MXC_CONFIG_BASE64: config },
    finish: async (run) => {
      try {
        const result = await run;
        if (result.exitCode !== 0 && !result.timedOut && !result.aborted) {
          const log = await fs.readFile(logFile, "utf-8").catch(() => "");
          if (!MXC_PROCESS_EXITED.test(log)) {
            throw new Error(`MXC could not run the command: ${result.stderr.trim()}`);
          }
        }
        return result;
      } finally {
        await fs.rm(logDir, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
      }
    },
  };
};
