---
"@voltagent/rag": patch
---

fix(rag): give every chunk `RecursiveChunker` expands from one paragraph its own id, instead of reusing the paragraph's starting index for all of them
