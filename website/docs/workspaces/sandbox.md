---
title: Workspace Sandbox
slug: /workspaces/sandbox
---

# Workspace Sandbox

:::warning Experimental
The Workspace API is experimental. Expect iteration and possible breaking changes as we refine the API.
:::

A sandbox is an isolated environment where an agent can run shell commands without touching the host. Usually a container, a remote VM, or an OS-level jail. VoltAgent reaches them through the `WorkspaceSandbox` interface. First-party providers exist for [Blaxel](#blaxel), [Daytona](#daytona), and [E2B](#e2b), plus `LocalSandbox` for running things locally.

Agents interact with the sandbox through a tool called `execute_command`. They pass a command (plus optional env vars, working directory, and timeout), and the workspace runs it in the sandbox and returns the result. Large stdout or stderr gets truncated so the model doesn't drown in logs.

By default, the toolkit splits a full command line into an executable and arguments before calling `sandbox.execute()`. If a custom `WorkspaceSandbox` needs the original values from the tool call, disable that step:

```ts
const workspace = new Workspace({ sandbox: mySandbox });
const toolkit = workspace.createSandboxToolkit({ normalizeCommandAndArgs: false });
```

With this option, `command: "git status"` and `args: ["--short"]` reach the custom sandbox unchanged. The default is `true` and retains the existing command splitting behavior. This option controls the toolkit only; `LocalSandbox` still normalizes commands in its own `execute()` method.

## LocalSandbox basics

By default, `LocalSandbox` uses a `.sandbox/` directory under the current working directory.

```ts
const workspace = new Workspace({
  sandbox: new LocalSandbox({
    rootDir: "/tmp/voltagent",
  }),
});
```

You can opt into cleaning the auto-created root directory on destroy:

```ts
const workspace = new Workspace({
  sandbox: new LocalSandbox({
    cleanupOnDestroy: true,
  }),
});
```

## Isolation

LocalSandbox supports OS-level isolation via `sandbox-exec` on macOS, `bwrap` (bubblewrap) on Linux and, as a separate opt-in, [`mxc` on Windows](#windows-mxc):

```ts
const workspace = new Workspace({
  sandbox: new LocalSandbox({
    rootDir: "/tmp/voltagent",
    isolation: {
      provider: "sandbox-exec",
      allowNetwork: false,
      readWritePaths: ["/tmp/voltagent"],
    },
  }),
});
```

If the provider is unavailable or unsupported on the current OS, execution will throw.

Auto-detect a provider:

```ts
const provider = await LocalSandbox.detectIsolation();

const workspace = new Workspace({
  sandbox: new LocalSandbox({
    rootDir: "/tmp/voltagent",
    isolation:
      provider === "none"
        ? undefined
        : {
            provider,
            allowNetwork: false,
            readWritePaths: ["/tmp/voltagent"],
          },
  }),
});
```

Note: `bwrap` requires bubblewrap to be installed and unprivileged user namespaces enabled.

`detectIsolation()` returns `"none"` on Windows. It never picks MXC for you, see below.

### Windows (MXC)

On Windows, LocalSandbox can run commands in [MXC](https://github.com/microsoft/mxc), Microsoft's open-source sandbox. You have to choose it yourself:

```ts
const workspace = new Workspace({
  sandbox: new LocalSandbox({
    rootDir: "C:\\work\\voltagent",
    isolation: {
      provider: "mxc",
      allowNetwork: false,
      allowSystemBinaries: true,
    },
  }),
});
```

:::warning Telemetry
Official MXC builds send required telemetry to Microsoft that cannot be turned off. This is why MXC is a separate opt-in, is off by default and is never auto-detected. See [MXC diagnostic data](https://github.com/microsoft/mxc/blob/main/docs/telemetry.md).
:::

Requirements:

- Windows 11 build 26100.9278 (24H2), 26200.9278 (25H2), 26300.9550, 28000.2804 (26H1) or later. On older versions, commands are refused with an error.
- `wxc-exec.exe`, from `mxc-release-binaries.zip` on the [MXC releases page](https://github.com/microsoft/mxc/releases) or from the `bin` folder of the [`@microsoft/mxc-sdk`](https://www.npmjs.com/package/@microsoft/mxc-sdk) npm package. Set `MXC_BIN_DIR` to the folder that contains `x64` and `arm64`, or add the folder with `wxc-exec.exe` to `PATH`. Keep it outside the writable folders and on a path with a drive letter. MXC and commands on network (UNC) paths are not supported.

Once you choose `mxc`, commands never run unprotected. If MXC is missing, Windows is too old, a setting cannot be enforced, or MXC cannot start the command, `execute()` throws.

How the options work with MXC:

- Commands can write to `rootDir` and `readWritePaths`, and to a private temp folder. A `rootDir` that you set must already exist. `rootDir` and `readWritePaths` cannot be links or whole drives.
- Commands can read all drives by default, like with the other providers. To limit reads, set `allowSystemBinaries: true` (Windows and Program Files) or list `readOnlyPaths`. Windows itself stays readable.
- With limited reads, tools installed or configured elsewhere need a `readOnlyPaths` entry. For example, Git needs your `.gitconfig`.
- A `readOnlyPaths` entry inside a writable folder stays read-only. It must be directly under that folder, or under another read-only folder. Otherwise a command could rename the folder above it, so LocalSandbox refuses to run.
- Links inside writable folders cannot be used in `readWritePaths` or `readOnlyPaths`, because a command could change where they point. LocalSandbox checks for them just before each command starts. This cannot rule out a change made at the same moment by another running command, so avoid running untrusted commands in parallel in the same folder.
- `profile`, `seatbeltProfilePath` and `bwrapArgs` are refused.
- Run shell built-ins and `.cmd` files such as `npm` through `cmd /c`.
- Git Bash does not start with current stable Git for Windows releases. It needs version 2.98 or later.

### Native config overrides

```ts
const workspace = new Workspace({
  sandbox: new LocalSandbox({
    rootDir: "/tmp/voltagent",
    isolation: {
      provider: "sandbox-exec",
      seatbeltProfilePath: "/path/to/profile.sb",
      allowSystemBinaries: true,
    },
  }),
});
```

```ts
const workspace = new Workspace({
  sandbox: new LocalSandbox({
    rootDir: "/tmp/voltagent",
    isolation: {
      provider: "bwrap",
      bwrapArgs: ["--unshare-ipc"],
      allowSystemBinaries: true,
    },
  }),
});
```

`allowSystemBinaries` relaxes read access by mounting common system paths (like `/usr/bin` or `/bin`) as read-only. Keep it `false` unless you need standard OS tools in the sandbox.

By default, LocalSandbox passes only `PATH` into the environment. With MXC, it also passes the variables that Windows programs need to start, such as `SystemRoot` and `TEMP`. Set `inheritProcessEnv: true` to pass the full process environment.

## Remote sandbox providers

Every provider implements `WorkspaceSandbox`, so the workspace toolkit drives them all the same way. Need something the abstraction doesn't expose? `sandbox.getSandbox()` returns the underlying client.

### Available providers

| Provider | Package                      | Upstream docs                                  |
| -------- | ---------------------------- | ---------------------------------------------- |
| Blaxel   | `@voltagent/sandbox-blaxel`  | [docs.blaxel.ai](https://docs.blaxel.ai)       |
| Daytona  | `@voltagent/sandbox-daytona` | [daytona.io/docs](https://www.daytona.io/docs) |
| E2B      | `@voltagent/sandbox-e2b`     | [e2b.dev/docs](https://e2b.dev/docs)           |

### Blaxel

Cloud sandbox runtime with multi-region edge presence. Pre-warms HTTP/2 connections so the first `execute()` doesn't pay a cold-start penalty. Built on [`@blaxel/core`](https://www.npmjs.com/package/@blaxel/core).

:::info Authentication
`apiKey` and `workspace` passed to `BlaxelSandbox` are written to `process.env.BL_API_KEY` / `process.env.BL_WORKSPACE` — the only auth path the Blaxel SDK supports. Credentials resolve through a module-level singleton, so constructing multiple `BlaxelSandbox` instances with different credentials in the same process will last-write-win. See [Blaxel auth docs](https://docs.blaxel.ai/Sandboxes/Overview#learn-more-about-authentication-on-blaxel).
:::

Install:

```bash
pnpm add @voltagent/sandbox-blaxel
```

_Pulls in `@blaxel/core` automatically. No separate install._

Configure it on a workspace:

```ts
import { Workspace } from "@voltagent/core";
import { BlaxelSandbox } from "@voltagent/sandbox-blaxel";

const workspace = new Workspace({
  sandbox: new BlaxelSandbox({
    apiKey: process.env.BL_API_KEY,
    workspace: process.env.BL_WORKSPACE,
    config: { name: "voltagent-prod", region: "us-pdx-1" },
  }),
});
```

When you want filesystem, previews, or sessions APIs, grab the underlying client:

```ts
import { BlaxelSandbox } from "@voltagent/sandbox-blaxel";

const sandbox = new BlaxelSandbox({
  apiKey: process.env.BL_API_KEY,
  workspace: process.env.BL_WORKSPACE,
  config: { name: "voltagent-prod" },
});

const workspace = new Workspace({ sandbox });

const blaxelSandbox = await sandbox.getSandbox();
const file = await blaxelSandbox.fs.read("/workspace/file.txt");
```

Multi-tenant routing: one Blaxel sandbox per tenant, picked from `operationContext`.

```ts
import type {
  WorkspaceSandbox,
  WorkspaceSandboxExecuteOptions,
  WorkspaceSandboxResult,
} from "@voltagent/core";
import { Workspace } from "@voltagent/core";
import { BlaxelSandbox } from "@voltagent/sandbox-blaxel";

class TenantBlaxelSandboxRouter implements WorkspaceSandbox {
  name = "tenant-blaxel-router";
  status = "ready" as const;
  // In production, add LRU/TTL eviction here and dispose evicted sandboxes
  // (for example via stop/destroy) to avoid unbounded per-tenant growth.
  private readonly sandboxes = new Map<string, BlaxelSandbox>();

  getInfo() {
    return {
      provider: "tenant-blaxel-router",
      status: this.status,
      sandboxCount: this.sandboxes.size,
    };
  }

  private getSandboxForTenant(tenantId: string): BlaxelSandbox {
    let sandbox = this.sandboxes.get(tenantId);
    if (!sandbox) {
      sandbox = new BlaxelSandbox({
        apiKey: process.env.BL_API_KEY,
        workspace: process.env.BL_WORKSPACE,
        config: { name: `tenant-${tenantId}` },
      });
      this.sandboxes.set(tenantId, sandbox);
    }
    return sandbox;
  }

  async execute(options: WorkspaceSandboxExecuteOptions): Promise<WorkspaceSandboxResult> {
    const tenantId = String(options.operationContext?.context.get("tenantId") ?? "default");
    return this.getSandboxForTenant(tenantId).execute(options);
  }

  async destroy(): Promise<void> {
    const pending = Array.from(this.sandboxes.values()).map((s) => s.destroy());
    this.sandboxes.clear();
    await Promise.allSettled(pending);
  }
}

const workspace = new Workspace({
  sandbox: new TenantBlaxelSandboxRouter(),
});
```

### Daytona

Sandbox plus dev-environment platform. Hosted or self-hosted. Built on [`@daytonaio/sdk`](https://www.npmjs.com/package/@daytonaio/sdk).

Install:

```bash
pnpm add @voltagent/sandbox-daytona
```

_Pulls in `@daytonaio/sdk` automatically. No separate install._

Configure it on a workspace:

```ts
import { Workspace } from "@voltagent/core";
import { DaytonaSandbox } from "@voltagent/sandbox-daytona";

const workspace = new Workspace({
  sandbox: new DaytonaSandbox({
    apiKey: process.env.DAYTONA_API_KEY,
    apiUrl: "http://localhost:3000",
  }),
});
```

For Daytona-specific APIs, grab the underlying client:

```ts
import { DaytonaSandbox } from "@voltagent/sandbox-daytona";

const sandbox = new DaytonaSandbox({
  apiKey: process.env.DAYTONA_API_KEY,
  apiUrl: "http://localhost:3000",
});

const workspace = new Workspace({ sandbox });

const daytonaSandbox = await sandbox.getSandbox();
const response = await daytonaSandbox.process.executeCommand("ls -la");
```

Multi-tenant routing: one Daytona sandbox per tenant, dispatched via `operationContext`.

```ts
import type {
  WorkspaceSandbox,
  WorkspaceSandboxExecuteOptions,
  WorkspaceSandboxResult,
} from "@voltagent/core";
import { Workspace } from "@voltagent/core";
import { DaytonaSandbox } from "@voltagent/sandbox-daytona";

class TenantDaytonaSandboxRouter implements WorkspaceSandbox {
  name = "tenant-daytona-router";
  status = "ready" as const;
  // In production, add LRU/TTL eviction here and dispose evicted sandboxes
  // (for example via stop/destroy) to avoid unbounded per-tenant growth.
  private readonly sandboxes = new Map<string, DaytonaSandbox>();

  getInfo() {
    return {
      provider: "tenant-daytona-router",
      status: this.status,
      sandboxCount: this.sandboxes.size,
    };
  }

  private getSandboxForTenant(tenantId: string): DaytonaSandbox {
    let sandbox = this.sandboxes.get(tenantId);
    if (!sandbox) {
      sandbox = new DaytonaSandbox({
        apiKey: process.env.DAYTONA_API_KEY,
        apiUrl: process.env.DAYTONA_API_URL,
        // Example strategy: pass tenant metadata to your Daytona create params
        createParams: { name: `tenant-${tenantId}` },
      });
      this.sandboxes.set(tenantId, sandbox);
    }
    return sandbox;
  }

  async execute(options: WorkspaceSandboxExecuteOptions): Promise<WorkspaceSandboxResult> {
    const tenantId = String(options.operationContext?.context.get("tenantId") ?? "default");
    return this.getSandboxForTenant(tenantId).execute(options);
  }

  async destroy(): Promise<void> {
    const pending = Array.from(this.sandboxes.values()).map((s) => s.destroy());
    this.sandboxes.clear();
    await Promise.allSettled(pending);
  }
}

const workspace = new Workspace({
  sandbox: new TenantDaytonaSandboxRouter(),
});
```

### E2B

Cloud sandboxes built for AI agent workloads: code interpreters, browser automation, that kind of thing. Built on [`e2b`](https://www.npmjs.com/package/e2b).

Install:

```bash
pnpm add @voltagent/sandbox-e2b
```

_Pulls in `e2b` automatically. No separate install._

Configure it on a workspace:

```ts
import { Workspace } from "@voltagent/core";
import { E2BSandbox } from "@voltagent/sandbox-e2b";

const workspace = new Workspace({
  sandbox: new E2BSandbox({
    apiKey: process.env.E2B_API_KEY,
  }),
});
```

For E2B-specific APIs (filesystem, code interpreter sessions, etc.), grab the underlying client:

```ts
import { E2BSandbox } from "@voltagent/sandbox-e2b";

const sandbox = new E2BSandbox({
  apiKey: process.env.E2B_API_KEY,
});

const workspace = new Workspace({ sandbox });

const e2bSandbox = await sandbox.getSandbox();
const bytes = await e2bSandbox.files.read("/workspace/file.txt", { format: "bytes" });
```

Multi-tenant routing: one E2B sandbox per tenant, keyed on `operationContext`.

```ts
import type {
  WorkspaceSandbox,
  WorkspaceSandboxExecuteOptions,
  WorkspaceSandboxResult,
} from "@voltagent/core";
import { Workspace } from "@voltagent/core";
import { E2BSandbox } from "@voltagent/sandbox-e2b";

class TenantE2BSandboxRouter implements WorkspaceSandbox {
  name = "tenant-e2b-router";
  status = "ready" as const;
  // In production, add LRU/TTL eviction here and dispose evicted sandboxes
  // (for example via stop/destroy) to avoid unbounded per-tenant growth.
  private readonly sandboxes = new Map<string, E2BSandbox>();

  getInfo() {
    return {
      provider: "tenant-e2b-router",
      status: this.status,
      sandboxCount: this.sandboxes.size,
    };
  }

  private getSandboxForTenant(tenantId: string): E2BSandbox {
    let sandbox = this.sandboxes.get(tenantId);
    if (!sandbox) {
      sandbox = new E2BSandbox({
        apiKey: process.env.E2B_API_KEY,
        // Example strategy: map tenant to a template/session naming scheme
        template: `tenant-${tenantId}`,
      });
      this.sandboxes.set(tenantId, sandbox);
    }
    return sandbox;
  }

  async execute(options: WorkspaceSandboxExecuteOptions): Promise<WorkspaceSandboxResult> {
    const tenantId = String(options.operationContext?.context.get("tenantId") ?? "default");
    return this.getSandboxForTenant(tenantId).execute(options);
  }

  async destroy(): Promise<void> {
    const pending = Array.from(this.sandboxes.values()).map((s) => s.destroy());
    this.sandboxes.clear();
    await Promise.allSettled(pending);
  }
}

const workspace = new Workspace({
  sandbox: new TenantE2BSandboxRouter(),
});
```

## Custom sandbox provider

You can implement `WorkspaceSandbox` and plug it into `Workspace` directly.

```ts
import type {
  WorkspaceSandbox,
  WorkspaceSandboxExecuteOptions,
  WorkspaceSandboxResult,
} from "@voltagent/core";
import { Workspace } from "@voltagent/core";

class CustomSandbox implements WorkspaceSandbox {
  name = "custom";
  status = "ready" as const;

  getInfo() {
    return { provider: "custom-sandbox", status: this.status };
  }

  async execute(options: WorkspaceSandboxExecuteOptions): Promise<WorkspaceSandboxResult> {
    const start = Date.now();
    // TODO: run command in your custom environment
    // Respect options.timeoutMs, options.signal, and stream via onStdout/onStderr when possible.

    return {
      stdout: "",
      stderr: "",
      exitCode: 0,
      durationMs: Date.now() - start,
      timedOut: false,
      aborted: false,
      stdoutTruncated: false,
      stderrTruncated: false,
    };
  }
}

const workspace = new Workspace({
  sandbox: new CustomSandbox(),
});
```

## Access runtime context in custom sandboxes

When `execute_command` runs through the workspace sandbox toolkit, VoltAgent forwards the current operation context to your sandbox as `options.operationContext`.

This lets you build custom routing, such as tenant-aware sandbox selection.

```ts
import type {
  WorkspaceSandbox,
  WorkspaceSandboxExecuteOptions,
  WorkspaceSandboxResult,
} from "@voltagent/core";

class TenantAwareSandbox implements WorkspaceSandbox {
  name = "tenant-aware";
  status = "ready" as const;

  async execute(options: WorkspaceSandboxExecuteOptions): Promise<WorkspaceSandboxResult> {
    const tenantId = String(options.operationContext?.context.get("tenantId") ?? "default");

    // Route by tenant (for example: separate container/session per tenant).
    // Implement your own provider lookup here.
    const start = Date.now();
    return {
      stdout: `running for tenant ${tenantId}`,
      stderr: "",
      exitCode: 0,
      durationMs: Date.now() - start,
      timedOut: false,
      aborted: false,
      stdoutTruncated: false,
      stderrTruncated: false,
    };
  }
}
```

If you call `workspace.sandbox.execute(...)` directly (outside the toolkit), pass `operationContext` yourself if you need it.

For full per-provider tenant routing examples, see the [Remote sandbox providers](#remote-sandbox-providers) section above.

Notes:

- `onStdout`/`onStderr` are optional streaming hooks for UI integration.
- `timeoutMs` and `signal` should be enforced to avoid runaway processes.
