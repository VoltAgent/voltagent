---
"@voltagent/core": patch
---

fix(core): `MessageContentBuilder.addFile` now sets `mediaType` on the file part, which is the field the AI SDK reads, instead of `mimeType`. When no type is passed, the key is left out instead of being set to `undefined`.
