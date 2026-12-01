---
"@voltagent/resumable-streams": patch
---

Clear the stream registered by the finishing chat response, even when registration finishes late. Failed registrations no longer clear a replacement stream.

Compare and delete active stream IDs atomically in the memory store and with VoltAgent's default Redis publisher. Custom publishers can provide their backend's atomic operation.
