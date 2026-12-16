---
"@voltagent/core": patch
---

fix(core): scope prompt cache keys by version and label

Include `label` (when `version` is not specified) in `VoltOpsPromptManagerImpl.getCacheKey()` and escape delimiter characters so labelled, unlabelled, and versioned prompt lookups do not share cache entries.

Fixes #1520
