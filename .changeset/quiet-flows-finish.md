---
"@voltagent/resumable-streams": patch
---

Clear the stream registered by the finishing chat response, even when registration finishes late. Failed registrations no longer clear a replacement stream.

Compare and delete active stream IDs atomically in the memory store and with default or supplied Node Redis publishers. The Redis script requires `EVAL`, `GET`, and `DEL` permissions. Other custom publishers can implement `compareAndDelete(key, expectedValue)` for atomic cleanup. Publishers without either capability use a non-atomic read followed by deletion or a short-lived expiry marker.
