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
[![npm version](https://img.shields.io/npm/v/@voltagent/sandbox-gmi.svg)](https://www.npmjs.com/package/@voltagent/sandbox-gmi)
[![npm downloads](https://img.shields.io/npm/dm/@voltagent/sandbox-gmi.svg)](https://www.npmjs.com/package/@voltagent/sandbox-gmi)
[![Discord](https://img.shields.io/discord/1361559153780195478.svg?label=&logo=discord&logoColor=ffffff&color=7389D8&labelColor=6A7EC2)](https://s.voltagent.dev/discord)

</div>

## @voltagent/sandbox-gmi

A [GMI Cloud](https://www.gmicloud.ai) sandbox provider for VoltAgent's [Workspace](https://voltagent.dev/docs/workspaces/sandbox/) sandbox feature. `GmiSandbox` implements VoltAgent's `WorkspaceSandbox` contract, letting agents execute shell commands inside an isolated GMI Cloud sandbox instead of the local machine.

It talks to the [GMI Sandbox REST API](https://docs.gmicloud.ai/agentbox-api/sandbox/overview) directly and has no third-party runtime dependency.

---

## Install

```bash
npm install @voltagent/sandbox-gmi
# or
yarn add @voltagent/sandbox-gmi
# or
pnpm add @voltagent/sandbox-gmi
```

## Usage

Create an API key in the [GMI Cloud Console](https://console.gmicloud.ai) (Access → API Keys) and a sandbox template, then:

```typescript
import { Agent, Workspace } from "@voltagent/core";
import { GmiSandbox } from "@voltagent/sandbox-gmi";
import { openai } from "@ai-sdk/openai";

const sandbox = new GmiSandbox({
  apiKey: process.env.GMI_SANDBOX_API_KEY,
  templateId: "your-template-id",
  idcName: "us-central-iowa16",
  lifetimeSeconds: 3600,
});

const agent = new Agent({
  name: "my-agent",
  instructions: "A helpful assistant with sandboxed shell access",
  model: openai("gpt-4o-mini"),
  workspace: new Workspace({ sandbox }),
});
```

The sandbox is created on the first command, reused for the following ones, and deleted by `sandbox.destroy()` (or `workspace.destroy()`). The delete is best-effort: `destroy()` does not report a failed delete, and GMI also deletes the sandbox when its lifetime runs out.

To reuse a sandbox you already have, pass its ID instead. A paused sandbox is resumed, and `destroy()` leaves it running:

```typescript
const sandbox = new GmiSandbox({ sandboxId: "your-sandbox-id" });
```

For GMI APIs beyond `execute()`, such as file transfer, `getSandbox()` returns the sandbox's data-plane URL and token:

```typescript
const { dataPlaneUrl, accessToken } = await sandbox.getSandbox();
const res = await fetch(`${dataPlaneUrl}/files?path=/workspace/report.md`, {
  headers: { "X-Access-Token": accessToken },
});
```

## Configuration

`GmiSandboxOptions`:

| Option             | Type                     | Default                                                           | Description                                                                                 |
| ------------------ | ------------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `apiKey`           | `string`                 | `GMI_SANDBOX_API_KEY`                                             | GMI Cloud API key                                                                           |
| `baseUrl`          | `string`                 | `GMI_SANDBOX_BASE_URL`, then `https://console.gmicloud.ai/api/v2` | Control-plane URL                                                                           |
| `idcName`          | `string`                 | `GMI_SANDBOX_IDC_NAME`, then the organization's default IDC       | Region new sandboxes are created in                                                         |
| `templateId`       | `string`                 | —                                                                 | Template to create the sandbox from (set this or `snapshotId`)                              |
| `snapshotId`       | `string`                 | —                                                                 | Snapshot to create the sandbox from                                                         |
| `sandboxId`        | `string`                 | —                                                                 | Attach to an existing sandbox instead of creating one                                       |
| `lifetimeSeconds`  | `number`                 | GMI's default (300)                                               | Lifetime of a created sandbox; GMI deletes it when it runs out                              |
| `metadata`         | `Record<string, string>` | —                                                                 | Metadata labels on a created sandbox                                                        |
| `env`              | `Record<string, string>` | —                                                                 | Environment variables for every command; per-call `env` overrides them                      |
| `cwd`              | `string`                 | the template's working directory                                  | Default working directory; per-call `cwd` overrides it                                      |
| `user`             | `string`                 | the sandbox's default user                                        | User commands run as                                                                        |
| `defaultTimeoutMs` | `number`                 | `60000`                                                           | Default command timeout; per-call `timeoutMs` overrides it; `0` uses GMI's longest (1 hour) |
| `maxOutputBytes`   | `number`                 | `5 * 1024 * 1024` (5 MiB)                                         | Max stdout/stderr bytes kept per stream (GMI itself keeps at most 1 MiB)                    |
| `readyTimeoutMs`   | `number`                 | `300000`                                                          | How long to wait for a sandbox to start or resume                                           |
| `fetch`            | `typeof fetch`           | `globalThis.fetch`                                                | Custom `fetch` implementation                                                               |

## Behavior notes

- Commands run through the data plane's `POST /executions`, which waits up to 25 s for the result; longer commands are polled until they end.
- A call that times out or is aborted asks GMI to cancel the execution, which stops the command and every process it started. The cancel is best-effort: an `aborted` or `timedOut` result does not confirm that GMI stopped the command.
- GMI returns a command's output when it ends, so `onStdout` / `onStderr` receive the full output once instead of streaming it. `stdin` is not supported.

## Documentation

- [VoltAgent Workspace Sandbox](https://voltagent.dev/docs/workspaces/sandbox/)
- [GMI Sandbox API](https://docs.gmicloud.ai/agentbox-api/sandbox/overview)

## License

Licensed under the MIT License, Copyright © 2026-present VoltAgent.
