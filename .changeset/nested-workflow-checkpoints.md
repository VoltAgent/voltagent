---
"@voltagent/core": patch
---

Give each nested `andWorkflow` run its own execution ID so children sharing a storage adapter cannot overwrite the parent checkpoint or each other's results.
Bulk restart skips nested runs because restarting the parent reruns its unfinished step. Independent time-travel replays and older roots with unversioned metadata remain restartable.
Skipped child attempts retain their recorded status. The sweep cannot tell whether a child is still executing in another process.
If a nested workflow suspends, the parent step fails with the child execution ID instead of advancing with a null result or retrying the approval. Resuming the child does not resume the failed parent. Child errors and cancellation now reach the parent step as well.
