---
"@voltagent/postgres": patch
---

fix(postgres): Save workflow state with a single atomic upsert so a failed rollback on a lost connection cannot hide the original write error.
