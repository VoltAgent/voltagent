---
"@voltagent/core": patch
---

Forward the parent `PlanAgent`'s `hooks` to its built-in `general-purpose` subagent so hooks such as `onToolStart` (including `ToolDeniedError` enforcement) and `onToolEnd` apply to delegated tool calls.
