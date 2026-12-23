---
title: Workspace Sandbox
slug: /workspaces/sandbox
---

# Workspace Sandbox

:::warning Experimental
The Workspace API is experimental. Expect iteration and possible breaking changes as we refine the API.
:::

A sandbox is an isolated environment where an agent can run shell commands without touching the host. Usually a container, a remote VM, or an OS-level jail. VoltAgent reaches them through the `WorkspaceSandbox` interface. First-party providers exist for [Blaxel](#blaxel), [Daytona](#daytona), [E2B](#e2b), and [GMI Cloud](#gmi-cloud), plus `LocalSandbox` for running things locally.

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

## Isolation (macOS + Linux)

LocalSandbox supports OS-level isolation via `sandbox-exec` on macOS and `bwrap` (bubblewrap) on Linux:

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

By default, LocalSandbox passes only `PATH` into the environment. Set `inheritProcessEnv: true` to pass the full process environment.

## Remote sandbox providers

Every provider implements `WorkspaceSandbox`, so the workspace toolkit drives them all the same way. Need something the abstraction doesn't expose? `sandbox.getSandbox()` returns the underlying client.

### Available providers

| Provider  | Package                      | Upstream docs                                                              |
| --------- | ---------------------------- | -------------------------------------------------------------------------- |
| Blaxel    | `@voltagent/sandbox-blaxel`  | [docs.blaxel.ai](https://docs.blaxel.ai)                                   |
| Daytona   | `@voltagent/sandbox-daytona` | [daytona.io/docs](https://www.daytona.io/docs)                             |
| E2B       | `@voltagent/sandbox-e2b`     | [e2b.dev/docs](https://e2b.dev/docs)                                       |
| GMI Cloud | `@voltagent/sandbox-gmi`     | [docs.gmicloud.ai](https://docs.gmicloud.ai/agentbox-api/sandbox/overview) |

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

### GMI Cloud

Cloud sandboxes on [GMI Cloud](https://www.gmicloud.ai), created from a template or snapshot you build in the GMI Cloud Console, in the region (IDC) you pick. Talks to the [GMI Sandbox REST API](https://docs.gmicloud.ai/agentbox-api/sandbox/overview) directly, with no extra SDK.

Install:

```bash
pnpm add @voltagent/sandbox-gmi
```

Configure it on a workspace. `apiKey`, `idcName`, and `baseUrl` fall back to `GMI_SANDBOX_API_KEY`, `GMI_SANDBOX_IDC_NAME`, and `GMI_SANDBOX_BASE_URL`, the same variables the official GMI Sandbox SDK reads:

```ts
import { Workspace } from "@voltagent/core";
import { GmiSandbox } from "@voltagent/sandbox-gmi";

const workspace = new Workspace({
  sandbox: new GmiSandbox({
    apiKey: process.env.GMI_SANDBOX_API_KEY,
    templateId: "your-template-id",
    idcName: "us-central-iowa16",
    lifetimeSeconds: 3600,
  }),
});
```

The sandbox is created on the first command and deleted, best-effort, on `destroy()`. GMI also deletes it when `lifetimeSeconds` runs out (GMI's default is 300). Pass `sandboxId` instead of `templateId` to attach to a sandbox you already have; a paused one is resumed, and `destroy()` leaves it running.

GMI returns a command's output when it ends, so `onStdout` / `onStderr` receive it once rather than streamed. A timeout or abort asks GMI to cancel the execution, which stops every process the command started; the cancel is best-effort, so an `aborted` or `timedOut` result does not confirm it.

For GMI APIs beyond `execute()`, such as file transfer, grab the sandbox's data-plane URL and token:

```ts
import { Workspace } from "@voltagent/core";
import { GmiSandbox } from "@voltagent/sandbox-gmi";

const sandbox = new GmiSandbox({ templateId: "your-template-id" });

const workspace = new Workspace({ sandbox });

const { dataPlaneUrl, accessToken } = await sandbox.getSandbox();
const res = await fetch(`${dataPlaneUrl}/files?path=/workspace/file.txt`, {
  headers: { "X-Access-Token": accessToken },
});
```

Multi-tenant routing: one GMI sandbox per tenant, chosen from `operationContext` and labeled with metadata. Calls without a `tenantId` are rejected rather than sharing a sandbox.

```ts
import type {
  WorkspaceSandbox,
  WorkspaceSandboxExecuteOptions,
  WorkspaceSandboxResult,
} from "@voltagent/core";
import { Workspace } from "@voltagent/core";
import { GmiSandbox } from "@voltagent/sandbox-gmi";

class TenantGmiSandboxRouter implements WorkspaceSandbox {
  name = "tenant-gmi-router";
  status = "ready" as const;
  // In production, add LRU/TTL eviction here and dispose evicted sandboxes
  // (for example via stop/destroy) to avoid unbounded per-tenant growth.
  private readonly sandboxes = new Map<string, GmiSandbox>();

  getInfo() {
    return {
      provider: "tenant-gmi-router",
      status: this.status,
      sandboxCount: this.sandboxes.size,
    };
  }

  private getSandboxForTenant(tenantId: string): GmiSandbox {
    let sandbox = this.sandboxes.get(tenantId);
    if (!sandbox) {
      sandbox = new GmiSandbox({
        apiKey: process.env.GMI_SANDBOX_API_KEY,
        templateId: "your-template-id",
        metadata: { tenant: tenantId },
      });
      this.sandboxes.set(tenantId, sandbox);
    }
    return sandbox;
  }

  async execute(options: WorkspaceSandboxExecuteOptions): Promise<WorkspaceSandboxResult> {
    const tenantId = options.operationContext?.context.get("tenantId");
    if (typeof tenantId !== "string" || tenantId.length === 0) {
      throw new Error("TenantGmiSandboxRouter needs a tenantId in the operation context");
    }
    return this.getSandboxForTenant(tenantId).execute(options);
  }

  async destroy(): Promise<void> {
    const pending = Array.from(this.sandboxes.values()).map((s) => s.destroy());
    this.sandboxes.clear();
    await Promise.allSettled(pending);
  }
}

const workspace = new Workspace({
  sandbox: new TenantGmiSandboxRouter(),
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
