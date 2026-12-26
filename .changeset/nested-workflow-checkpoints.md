---
"@voltagent/core": patch
---

Give each nested `andWorkflow` run its own execution ID so children sharing a storage adapter cannot overwrite the parent checkpoint or each other's results.
Bulk restart skips nested runs because restarting the parent reruns its unfinished step. Independent time-travel replays remain restartable.
