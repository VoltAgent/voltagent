---
"@voltagent/core": patch
"@voltagent/server-core": patch
"@voltagent/server-elysia": patch
"@voltagent/server-hono": patch
"@voltagent/serverless-hono": patch
---

Keep suspend and cancel controls available for an active workflow stream after resuming a suspended execution.

Return HTTP 409 if the same stream already has a resume in progress, so duplicate requests cannot start the suspended step twice.

Keep the conflict response body compatible with the documented error schema. Validate optional workflow resume bodies with Elysia's native optional schema.

Preserve raw SSE frames when starting or reattaching a workflow stream through Elysia.
