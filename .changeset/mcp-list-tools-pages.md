---
"@voltagent/core": patch
---

fix(mcp): follow `nextCursor` in `MCPClient.listTools()` so tools past the first `tools/list` page are no longer dropped
