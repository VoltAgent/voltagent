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
[![npm version](https://img.shields.io/npm/v/@voltagent/sandbox-boxd.svg)](https://www.npmjs.com/package/@voltagent/sandbox-boxd)
[![npm downloads](https://img.shields.io/npm/dm/@voltagent/sandbox-boxd.svg)](https://www.npmjs.com/package/@voltagent/sandbox-boxd)
[![Discord](https://img.shields.io/discord/1361559153780195478.svg?label=&logo=discord&logoColor=ffffff&color=7389D8&labelColor=6A7EC2)](https://s.voltagent.dev/discord)

</div>

## @voltagent/sandbox-boxd

A [boxd](https://boxd.sh?ref=voltagent) sandbox provider for VoltAgent's Workspace sandbox feature. `BoxdSandbox` implements VoltAgent's `WorkspaceSandbox` contract, letting agents execute shell commands inside a boxd machine instead of the local machine. A boxd machine is a full Ubuntu 24.04 VM with its own disk, so files and installed packages stay between commands.

---

## Install

```bash
npm install @voltagent/sandbox-boxd
# or
yarn add @voltagent/sandbox-boxd
# or
pnpm add @voltagent/sandbox-boxd
```

## Usage

```typescript
import { Agent, Workspace } from "@voltagent/core";
import { BoxdSandbox } from "@voltagent/sandbox-boxd";
import { openai } from "@ai-sdk/openai";

const sandbox = new BoxdSandbox({
  apiKey: process.env.BOXD_API_KEY,
});

const agent = new Agent({
  name: "my-agent",
  instructions: "A helpful assistant with sandboxed shell access",
  model: openai("gpt-4o-mini"),
  workspace: new Workspace({ sandbox }),
});
```

The machine is created on the first `execute()` or `getSandbox()` call. It is created isolated: it can't reach other machines in your boxd org and holds no boxd credentials. `destroy()`, which `Workspace.destroy()` calls, deletes it. Machines don't expire by themselves, so call `destroy()` when you are done. If it fails, it throws and you can call it again. Set `onDestroy: "hibernate"` to keep the machine's memory and disk and attach to it again later with `machineId`. As a safety net for a process that exits without `destroy()`, `createParams: { deleteAfter: 3600 }` deletes the machine an hour after it was created, whatever happens.

## Configuration

`BoxdSandboxOptions`:

| Option             | Type                                | Default                               | Description                                                                                                            |
| ------------------ | ----------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `apiKey`           | `string`                            | `BOXD_API_KEY`                        | boxd API key                                                                                                           |
| `org`              | `string`                            | `BOXD_ORG`                            | Organization to create the machine in. Unset creates a personal machine                                                |
| `region`           | `string`                            | `BOXD_REGION`                         | Region for the machine, for example `fra` or `nyc`                                                                     |
| `baseURL`          | `string`                            | `BOXD_BASE_URL`                       | API endpoint                                                                                                           |
| `clientOptions`    | `BoxdOptions`                       | None                                  | Extra options for the `Boxd` client constructor                                                                        |
| `client`           | `Boxd`                              | None                                  | A client to use instead of creating one. The sandbox never closes it                                                   |
| `machineId`        | `string`                            | None                                  | Run commands in an existing machine instead of creating one. A stopped machine is started first                        |
| `createParams`     | `MachineCreateParams`               | None                                  | Passed to `client.machines.create()`: `name`, `labels`, `config` (size, auto-suspend), `fromSnapshot`, `spec` and more |
| `isolated`         | `boolean`                           | `true`                                | Create the machine isolated. Ignored with `createParams.spec` (the spec decides) and with `machineId`                  |
| `readyTimeoutMs`   | `number`                            | `120000`                              | How long to wait for a new or started machine to accept commands                                                       |
| `onDestroy`        | `"delete" \| "hibernate" \| "keep"` | `"delete"`, `"keep"` with `machineId` | What `destroy()` does with the machine                                                                                 |
| `env`              | `Record<string, string>`            | None                                  | Default environment variables merged into every `execute()` call                                                       |
| `cwd`              | `string`                            | None                                  | Default working directory for `execute()`; per-call `cwd` overrides it                                                 |
| `defaultTimeoutMs` | `number`                            | `60000`                               | Default command timeout; per-call `timeoutMs` overrides it; `0` disables it                                            |
| `maxOutputBytes`   | `number`                            | `5 * 1024 * 1024` (5 MiB)             | Max stdout/stderr bytes kept per stream before truncation                                                              |

Commands run as the user `boxd` (passwordless sudo, home `/home/boxd`). `stdout` and `stderr` stream to `onStdout` and `onStderr`, `stdin` is supported, and a timeout or an aborted `signal` stops the command in the machine. The timeout covers the command, not creating the machine (`readyTimeoutMs` bounds that); an abort while the machine is being created returns at once. A machine that was stopped is started again before the command runs. Each argument is quoted on its own, so run pipes and `&&` through `sh -c '...'`.

Use `getSandbox()` to get the boxd client and the machine for boxd APIs beyond `execute()`:

```typescript
const { client, machine } = await sandbox.getSandbox();
await client.machines.files.upload(machine.id, "/home/boxd/data.csv", csv);
const fork = await client.machines.fork(machine.id);
```

## Testing

Unit tests run against a fake client: `pnpm --filter @voltagent/sandbox-boxd test`. To run the live test against real boxd machines, set `BOXD_API_KEY` (and `BOXD_ORG` if you use one) and run `pnpm --filter @voltagent/sandbox-boxd test:e2e`. Each live test deletes the machine it created.

## Documentation

- [VoltAgent Documentation](https://voltagent.dev/docs/)
- [boxd Documentation](https://docs.boxd.sh)
- [boxd TypeScript SDK](https://www.npmjs.com/package/@boxd-sh/sdk)

## License

Licensed under the MIT License, Copyright © 2026-present VoltAgent.
