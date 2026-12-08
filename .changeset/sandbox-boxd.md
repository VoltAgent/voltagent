---
"@voltagent/sandbox-boxd": minor
---

Add `@voltagent/sandbox-boxd`, a workspace sandbox provider that runs your agents' shell commands in a [boxd](https://boxd.sh?ref=voltagent) machine, a full Ubuntu VM with its own disk.

```ts
import { Workspace } from "@voltagent/core";
import { BoxdSandbox } from "@voltagent/sandbox-boxd";

const workspace = new Workspace({
  sandbox: new BoxdSandbox({
    apiKey: process.env.BOXD_API_KEY,
    region: "fra",
  }),
});
```

Supports streaming stdout/stderr, stdin, per-call timeouts and `AbortSignal` that stop the command in the machine, output truncation, lazy creation of an isolated machine, attaching to an existing machine with `machineId`, and `destroy()` that deletes, hibernates or keeps the machine. Reach the boxd client and the machine via `sandbox.getSandbox()` for files, forks and snapshots.
