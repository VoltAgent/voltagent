---
"@voltagent/rag": patch
---

fix(rag): build `SentenceChunker` chunk content from the reported sentence range, so it no longer drifts across a sentence boundary when prefix token counts are not additive
