---
"@voltagent/core": patch
---

fix(core): coalesce concurrent `MCPClient.connect()` calls and guard against stale completions after `disconnect()`
