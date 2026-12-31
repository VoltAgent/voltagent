---
"@voltagent/core": minor
---

feat(core): add an opt-in `mxc` isolation provider for `LocalSandbox` on Windows

`isolation: { provider: "mxc" }` runs commands in [MXC](https://github.com/microsoft/mxc) process containers. It needs a recent Windows 11 update and a separate MXC install. Official MXC builds send telemetry that cannot be turned off, so MXC is never auto-detected. Nothing changes for other providers.
