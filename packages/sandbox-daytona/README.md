<div align="center">
<a href="https://voltagent.dev/">
<img width="1500" height="276" alt="voltagent" src="https://github.com/user-attachments/assets/d9ad69bd-b905-42a3-81af-99a0581348c0" />
</a>

<h3 align="center">
AI Agent Engineering Platform
</h3>

<div align="center">
    <a href="https://voltagent.dev">Home Page</a> |
    <a href="https://voltagent.dev/docs/">Documentation</a> |
    <a href="https://github.com/voltagent/voltagent/tree/main/examples">Examples</a>
</div>
</div>

<br/>

<div align="center">

[![GitHub issues](https://img.shields.io/github/issues/voltagent/voltagent)](https://github.com/voltagent/voltagent/issues)
[![GitHub pull requests](https://img.shields.io/github/issues-pr/voltagent/voltagent)](https://github.com/voltagent/voltagent/pulls)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![npm version](https://img.shields.io/npm/v/@voltagent/sandbox-daytona.svg)](https://www.npmjs.com/package/@voltagent/sandbox-daytona)
[![npm downloads](https://img.shields.io/npm/dm/@voltagent/sandbox-daytona.svg)](https://www.npmjs.com/package/@voltagent/sandbox-daytona)
[![Discord](https://img.shields.io/discord/1361559153780195478.svg?label=&logo=discord&logoColor=ffffff&color=7389D8&labelColor=6A7EC2)](https://s.voltagent.dev/discord)

</div>

## @voltagent/sandbox-daytona

A [Daytona](https://www.daytona.com/) sandbox provider for VoltAgent's Workspace sandbox feature. `DaytonaSandbox` implements VoltAgent's `WorkspaceSandbox` contract, letting agents execute shell commands inside an isolated Daytona sandbox instead of the local machine.

There is one entry point per Daytona API:

| Import                          | Daytona API | Use it for                                                                                                                                  |
| ------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `@voltagent/sandbox-daytona/v2` | v2          | Daytona Cloud. New Daytona accounts need it, because they can [create only GPU sandboxes on v0](https://www.daytona.com/docs/v0/quickstart) |
| `@voltagent/sandbox-daytona`    | v0          | Existing v0 projects, self-hosted Daytona and custom API URLs                                                                               |

---

## Daytona v2

### Install

Requires Node.js 22.15 or later.

```bash
npm install @voltagent/sandbox-daytona @daytona/sdk
# or
yarn add @voltagent/sandbox-daytona @daytona/sdk
# or
pnpm add @voltagent/sandbox-daytona @daytona/sdk
```

### Usage

```typescript
import { Agent, Workspace } from "@voltagent/core";
import { DaytonaSandbox } from "@voltagent/sandbox-daytona/v2";
import { openai } from "@ai-sdk/openai";

const sandbox = new DaytonaSandbox({
  apiKey: process.env.DAYTONA_API_KEY,
});

const agent = new Agent({
  name: "my-agent",
  instructions: "A helpful assistant with sandboxed shell access",
  model: openai("gpt-4o-mini"),
  workspace: new Workspace({ sandbox }),
});

// When you no longer need the sandbox:
await sandbox.destroy();
```

### Configuration

`DaytonaSandboxOptions`:

| Option                 | Type                         | Default                   | Description                                                                                                                          |
| ---------------------- | ---------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `apiKey`               | `string`                     | `DAYTONA_API_KEY`         | Daytona API key                                                                                                                      |
| `createParams`         | `DaytonaSandboxCreateParams` | —                         | Options for the Daytona SDK's `daytona.v2.create()`, plus `image`: the name or ID of an image that you pulled or built on Daytona v2 |
| `createTimeoutSeconds` | `number`                     | `120`                     | Time to create or restart the sandbox, including the wait for free capacity. Large images can need more                              |
| `clientOptions`        | `DaytonaConfig`              | —                         | Extra options passed to the `Daytona` SDK client constructor                                                                         |
| `env`                  | `Record<string, string>`     | —                         | Default environment variables merged into every `execute()` call                                                                     |
| `cwd`                  | `string`                     | —                         | Default working directory for `execute()`; per-call `cwd` overrides it                                                               |
| `defaultTimeoutMs`     | `number`                     | `60000`                   | Default command timeout; per-call `timeoutMs` overrides it; `0` disables it. It does not include creating the sandbox                |
| `maxOutputBytes`       | `number`                     | `5 * 1024 * 1024` (5 MiB) | Max stdout/stderr bytes kept per stream before truncation                                                                            |
| `sandbox`              | `DaytonaSandboxInstance`     | —                         | An existing Daytona v2 SDK sandbox to use instead of creating one. `destroy()` does not delete it                                    |

Use `getSandbox()` to get the running Daytona SDK sandbox for APIs beyond `execute()`, such as files and previews.

### Sandbox lifetime

- The first command creates the sandbox. Daytona stops it after 15 idle minutes, or after 24 hours. Its files are kept, but not its running processes. The next command starts it again.
- `createParams.lifecyclePolicy` changes these timers. With `createParams.persistent: false`, the sandbox cannot be stopped, so Daytona deletes it instead: the next command fails, because the files are gone, and the one after it gets a new sandbox.
- `stop()` stops the sandbox right away. `destroy()` deletes it, unless you passed it in as `sandbox`. A stopped sandbox is kept until you delete it.
- With a `createParams.name`, the same name and options lead back to the same sandbox, also after your process restarts. Daytona refuses the name with other options until that sandbox is deleted.
- When Daytona has no free capacity, a command waits for the sandbox for up to `createTimeoutSeconds`, and about 10 seconds more for Daytona's answer. Then it fails with an error from the SDK, usually `QueueTimeoutError`, or `RequestTimeoutError` if no answer came.
- A new sandbox that did not start in time is deleted (if that fails, `destroy()` tries again). One with a `name` is kept if it can still start, and so is a stopped one: the next command uses it, and `destroy()` deletes it.

### Moving from v0 to v2

Your Daytona API key works on both APIs. Sandboxes do not move: v2 creates new ones.

| v0                                                        | v2                                                                                                                                                                     |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apiUrl`                                                  | No counterpart. `@daytona/sdk` 2.x works only with Daytona Cloud                                                                                                       |
| `target`                                                  | `createParams.region`                                                                                                                                                  |
| `createParams.snapshot`                                   | `createParams.image`, with an image that you pulled or built on v2. Daytona copies v0 snapshots to v2 as images, but they could not be started yet on 31 December 2026 |
| `createParams.image`, such as `python:3.12-slim`          | Import it once with `daytona.v2.images.pull("python:3.12-slim", { name: "my-python" })`, then use that name                                                            |
| `createParams.envVars`                                    | `createParams.env`                                                                                                                                                     |
| `createParams.autoStopInterval: 30`                       | `createParams.lifecyclePolicy: { idleExpirySeconds: 1800 }`                                                                                                            |
| `createParams.resources: { cpu: 2, memory: 4, disk: 10 }` | `createParams.resources: { cpu: 1, memoryMib: 4096, diskMib: 10240 }`. `cpu` counts cores, and 1 core is 2 vCPUs                                                       |
| Commands run as `daytona` in `/home/daytona`              | Commands run as `root` in `/root` on the default image                                                                                                                 |
| stderr is part of `stdout`                                | `stdout` and `stderr` are separate, `onStdout`/`onStderr` stream the output, and `stdin` is sent to the command                                                        |
| A timeout throws, and an abort does not stop the command  | Both stop the command and return its output so far, with `timedOut` or `aborted` set                                                                                   |
| `getSandbox()` returns a v0 sandbox                       | `getSandbox()` returns a v2 sandbox. See the [SDK migration guide](https://github.com/daytona/clients/blob/main/upgrade/MIGRATION.md)                                  |

---

## Daytona v0

### Install

```bash
npm install @voltagent/sandbox-daytona
# or
yarn add @voltagent/sandbox-daytona
# or
pnpm add @voltagent/sandbox-daytona
```

### Usage

```typescript
import { Agent, Workspace } from "@voltagent/core";
import { DaytonaSandbox } from "@voltagent/sandbox-daytona";
import { openai } from "@ai-sdk/openai";

const sandbox = new DaytonaSandbox({
  apiKey: process.env.DAYTONA_API_KEY,
});

const agent = new Agent({
  name: "my-agent",
  instructions: "A helpful assistant with sandboxed shell access",
  model: openai("gpt-4o-mini"),
  workspace: new Workspace({ sandbox }),
});
```

### Configuration

`DaytonaSandboxOptions`:

| Option                 | Type                      | Default                   | Description                                                                          |
| ---------------------- | ------------------------- | ------------------------- | ------------------------------------------------------------------------------------ |
| `apiKey`               | `string`                  | —                         | Daytona API key                                                                      |
| `apiUrl`               | `string`                  | —                         | Daytona API URL (for self-hosted/custom deployments)                                 |
| `target`               | `string`                  | —                         | Daytona target region/runner                                                         |
| `clientOptions`        | `Record<string, unknown>` | —                         | Extra options passed to the underlying `Daytona` SDK client constructor              |
| `createParams`         | `Record<string, unknown>` | —                         | Params passed to the Daytona SDK's `client.create()` when provisioning a sandbox     |
| `createTimeoutSeconds` | `number`                  | —                         | Timeout (seconds) for sandbox creation                                               |
| `env`                  | `Record<string, string>`  | —                         | Default environment variables merged into every `execute()` call                     |
| `cwd`                  | `string`                  | —                         | Default working directory for `execute()`; per-call `cwd` overrides it               |
| `defaultTimeoutMs`     | `number`                  | `60000`                   | Default command timeout; per-call `timeoutMs` overrides it                           |
| `maxOutputBytes`       | `number`                  | `5 * 1024 * 1024` (5 MiB) | Max stdout/stderr bytes kept per stream before truncation                            |
| `sandbox`              | `DaytonaSandboxInstance`  | —                         | Pre-resolved Daytona SDK sandbox instance to reuse instead of provisioning a new one |

Use `getSandbox()` to access the underlying Daytona SDK sandbox instance directly for Daytona-specific APIs beyond `execute()`.

## Documentation

- [VoltAgent Documentation](https://voltagent.dev/docs/)
- [Daytona Documentation](https://www.daytona.com/docs)

## License

Licensed under the MIT License, Copyright © 2026-present VoltAgent.
