---
"@voltagent/rag": patch
---

fix(rag): report `TableChunker` chunk offsets against the original input, so table rows and surrounding prose no longer start at the extracted substring's zero
