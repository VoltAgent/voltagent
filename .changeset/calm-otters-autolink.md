---
"@voltagent/rag": patch
---

fix(rag): do not treat Markdown email autolinks such as `<paul@example.com>` as HTML tags in `detectFormat`, so auto chunking keeps the address instead of routing the document to the HTML chunker
