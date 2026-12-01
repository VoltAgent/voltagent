---
"@voltagent/resumable-streams": patch
---

Clear the stream registered by the finishing chat response, even when registration finishes late. Failed registrations no longer clear a replacement stream.

Compare and delete active stream IDs atomically in the memory store and with VoltAgent's default Redis publisher. The default Redis publisher requires `EVAL`, `GET`, and `DEL` permissions. For atomic cleanup with a supplied Redis client or other custom publisher, implement `compareAndDelete(key, expectedValue)`. Publishers without that operation use a non-atomic read followed by deletion or a short-lived expiry marker.
