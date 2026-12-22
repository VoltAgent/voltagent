---
"@voltagent/core": patch
---

fix(core): preserve `needsApproval`, `hooks`, and `mcp` metadata when PlanAgent wraps user tools for large tool result eviction, so approval-gated tools are no longer executed without approval
