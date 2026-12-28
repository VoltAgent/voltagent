# Approve a background job and keep its receipt

A user asks an agent to simulate 100,000 months of inventory demand. The calculation can outlive the conversation. What if the user approves twice, or the worker accepts the job but its reply never arrives?

This example uses a VoltAgent workflow for the decision and a read-only tool for later checks. It uses the Primitive Systems SDK to construct requests and replaces HTTP in memory. No model, account, API key or running worker is needed.

## Run locally

Use Node.js 24.20 or later on the 24.x line for the SDK and built-in SQLite. From a copy of this example outside the workspace, run:

```sh
npm install --ignore-scripts
npm run build
npm run dev
```

In a built VoltAgent workspace, run `pnpm dev` in this directory. Expect the checks to pass with 49,415 stockouts across 100,000 simulated months. Those numbers are fixture data. The demo replaces fetch before loading VoltAgent and sets `NODE_ENV=production` inside that process to skip the development model catalog refresh. It deletes its temporary database on exit.

## Follow one request

1. In [jobs.ts](src/jobs.ts), `prepare` stores the owner and bounded inputs under a new request ID. Call it once for each deliberate action. Keep that ID with the conversation and reuse it for every delivery of the same action.
2. The workflow suspends with the input for review. [demo.ts](src/demo.ts) simulates a human decision by resuming from the saved checkpoint. In an app, obtain `userId` from an authenticated server session. Keep the checkpoint and reviewed values on the server, bound to that owner's execution and target. A different request ID or changed input requires a fresh decision. Never let model output or an untrusted client supply resume options.
3. Two approvals race. Only the execution that changes the SQLite row from `waiting` to `unknown` can send the request. That change must commit before the network call. The request ID doubles as the service idempotency key.
4. A receipt for the expected job with a usable run ID changes the state to `accepted`. A malformed ID leaves the request `unknown`. After reopening SQLite, the status tool looks up the run by owner and request ID. It returns a small validated summary and withholds the provider run ID. An unrecognized status returns `unavailable`.

## Handle an uncertain outcome

A crash just before sending and a dropped acknowledgement can leave the same `unknown` row. Stop and reconcile it with the provider. Even a same-key retry can start the first job if the original never arrived. Require fresh authorization for that possibility and check the provider's deduplication window. A failed read can be retried without submitting anything.

The example persists submission records only. To recover an approval across process restarts, also configure [persistent workflow state](https://voltagent.dev/docs/workflows/suspend-resume/). For multiple app replicas, replace local SQLite with a shared database supporting the same conditional update.

## Adapt the worker

Keep the submission workflow behind a trusted server handler. Give the agent only the status tool. Replace the two calls to `jobs.runs` to use another runner. To use the [inventory job](https://github.com/primitivesystemsdev/examples/blob/main/jobs/inventory.ts), first deploy it separately and confirm the active version, destination and potential charge with the user. Use a server-only client scoped to read and run with automatic retries disabled. Keep one database per project and environment.

The contributor is affiliated with Primitive Systems. Hosted jobs can consume credit. The offline demo never submits one.
