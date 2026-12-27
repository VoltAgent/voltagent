---
"@voltagent/core": patch
---

fix(core): Report an error if storage rejects a workflow suspension write. Wait for the write to succeed before publishing `workflow-suspended`. Preserve the last stored checkpoint so callers can check its status before resuming or restarting.
