---
"@voltagent/sandbox-daytona": minor
---

feat(sandbox-daytona): add a provider for the Daytona v2 API, `@voltagent/sandbox-daytona/v2`

New Daytona accounts can [create only GPU sandboxes on the v0 API](https://www.daytona.com/docs/v0/quickstart), so `DaytonaSandbox` did not work for them. The new entry point has a `DaytonaSandbox` for the v2 API:

```bash
pnpm add @voltagent/sandbox-daytona @daytona/sdk
```

```ts
import { Workspace } from "@voltagent/core";
import { DaytonaSandbox } from "@voltagent/sandbox-daytona/v2";

const workspace = new Workspace({
  sandbox: new DaytonaSandbox({
    apiKey: process.env.DAYTONA_API_KEY,
  }),
});
```

- An idle sandbox stops after 15 minutes and keeps its files. The next command starts it again.
- `stop()` stops the sandbox and `destroy()` deletes it.
- stdout and stderr are separate and can be streamed, and `stdin` is supported.
- A timeout or an aborted `signal` stops the command in the sandbox and returns its output so far.
- When Daytona has no free capacity, a command waits for about `createTimeoutSeconds` and then fails.

It needs Node.js 22.15 or later. The main entry point still uses the v0 API, also for self-hosted Daytona, and does not change.

Fixes #1660
