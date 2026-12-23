---
"@voltagent/core": patch
---

fix(core): stop scheduling remaining `andForEach` items after a worker fails under `concurrency > 1`
