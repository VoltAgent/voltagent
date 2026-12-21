---
"@voltagent/resumable-streams": patch
---

Clear the stream registered by the finishing chat response, even when registration finishes late. Failed registrations no longer clear a replacement stream.

Compare and delete active stream IDs atomically in the memory store and in `createResumableStreamRedisStore` with either a default or supplied Node Redis publisher. The Redis script requires `EVAL`, `GET`, and `DEL` permissions. Publishers passed to `createResumableStreamGenericStore` and other custom Redis adapters must implement `compareAndDelete(key, expectedValue)` for atomic cleanup. The compatibility path uses separate read and delete operations or a short-lived expiry marker.
