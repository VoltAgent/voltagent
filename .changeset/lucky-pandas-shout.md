---
"@voltagent/core": patch
---

fix(core): opt agent AI SDK calls into `allowSystemInMessages` so `generateText`, `streamText`, `generateObject`, `streamObject`, conversation title generation, and summarization do not emit the AI SDK system-message security warning
