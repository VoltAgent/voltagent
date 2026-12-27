---
"@voltagent/rag": patch
---

fix(rag): preserve HTML tags and LaTeX commands in fenced code examples when `StructuredDocument` selects a chunker in `auto` mode.

`CodeChunker` now keeps punctuated language labels, excludes opening-line attributes from code, and reports original source ranges for oversized blocks split by tokens.
