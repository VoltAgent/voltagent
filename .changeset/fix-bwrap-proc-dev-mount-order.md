---
"@voltagent/core": patch
---

fix(core): mount `/proc` and `/dev` after root and workspace bind mounts in the Linux `bwrap` sandbox and append custom `bwrapArgs` before `--`. (Fixes #1628)
