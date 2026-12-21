---
"@voltagent/rag": patch
---

fix(rag): keep punctuated fence language labels such as `c++`, `c#` and `shell-session` intact in `CodeChunker` and `MarkdownChunker`, so the documented `c++` to `cpp` parser alias can be reached from a fence
