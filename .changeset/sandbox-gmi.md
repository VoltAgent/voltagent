---
"@voltagent/sandbox-gmi": minor
---

Add `@voltagent/sandbox-gmi` — a new workspace sandbox provider that runs your agents' shell commands inside [GMI Cloud](https://www.gmicloud.ai) sandboxes.

```ts
import { Workspace } from "@voltagent/core";
import { GmiSandbox } from "@voltagent/sandbox-gmi";

const workspace = new Workspace({
  sandbox: new GmiSandbox({
    apiKey: process.env.GMI_SANDBOX_API_KEY,
    templateId: "your-template-id",
    idcName: "us-central-iowa16",
  }),
});
```

Talks to the GMI Sandbox REST API directly, with no extra SDK dependency. Supports per-call timeouts and `AbortSignal` (both ask GMI to cancel the command in the sandbox, best-effort), output truncation, lazy creation from a template or snapshot, attaching to an existing sandbox with `sandboxId` (resuming it when paused), and a best-effort `destroy()` that deletes the sandbox it created. `sandbox.getSandbox()` returns the sandbox ID and its data-plane URL and token for GMI APIs beyond `execute()`, such as files.
