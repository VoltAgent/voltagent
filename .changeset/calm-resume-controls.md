---
"@voltagent/core": patch
"@voltagent/server-core": patch
"@voltagent/server-elysia": patch
"@voltagent/server-hono": patch
"@voltagent/serverless-hono": patch
---

Keep suspend and cancel controls available for an active workflow stream after resuming a suspended execution.

Return HTTP 409 if the same stream already has a resume in progress, so duplicate requests cannot start the suspended step twice.
