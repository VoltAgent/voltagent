---
title: MIND Memory
slug: /agents/memory/mind
---

# MIND Memory

[MIND](https://m-i-n-d.ai) is a hosted long-term memory and knowledge graph for AI agents. The community package [`@astramindapp/voltagent`](https://www.npmjs.com/package/@astramindapp/voltagent) connects it to VoltAgent in three ways:

- `MindStorageAdapter`: a storage adapter for `Memory`. Conversations and messages are written to MIND, so they survive restarts, and working memory is stored in MIND, so a user's working memory follows them across processes.
- `MindRetriever`: a retriever that searches the user's MIND knowledge graph before each answer. No embedding model or vector store is needed.
- `mindTools()`: `mind_remember`, `mind_query` and `mind_context` tools built with `createTool`.

:::note
This package is maintained by Astra AI, the company that builds MIND, not by the VoltAgent team. Source: [theastraway/mind-voltagent](https://github.com/theastraway/mind-voltagent).
:::

## Installation

```bash
npm install @astramindapp/voltagent
```

Create a MIND API key at [m-i-n-d.ai](https://m-i-n-d.ai) → Settings → Developer → API Keys and set it as `MIND_API_KEY`.

## Configuration

```ts
import { Agent, Memory } from "@voltagent/core";
import { MindRetriever, MindStorageAdapter, mindTools } from "@astramindapp/voltagent";

const agent = new Agent({
  name: "Assistant",
  instructions: "You are a helpful assistant with long-term memory.",
  model: "openai/gpt-4o-mini",
  memory: new Memory({
    storage: new MindStorageAdapter(), // reads MIND_API_KEY
    workingMemory: { enabled: true, scope: "user" },
  }),
  retriever: new MindRetriever(),
  tools: mindTools(),
});
```

Each piece works on its own. For example, keep `LibSQLMemoryAdapter` for storage and add only `MindRetriever` and `mindTools()`.

## One MIND account per key

A MIND API key belongs to one MIND account. `MindRetriever` and `mindTools()` do not filter by VoltAgent `userId`: with only `MIND_API_KEY` set, every user of the agent reads and writes the same MIND account, and one user's MIND context can be retrieved for another. Use the configuration above only for a single-user agent.

For an agent shared by several users, give each user their own MIND key and pass the signed-in user's key per call. The retriever and the tools read it from the `mindApiKey` context value:

```ts
// userMindKey comes from your verified server-side session, never from the request body
const result = await agent.generateText(input, {
  userId,
  context: new Map([["mindApiKey", userMindKey]]),
});
```

`MindStorageAdapter` does not use the per-call key. It always writes to the account of the key it was created with, so create one adapter (and one `Memory`) per MIND account, or keep a local storage adapter and use only `MindRetriever` and `mindTools()`.

## How data is stored

| VoltAgent                                    | MIND                                                                                   |
| -------------------------------------------- | -------------------------------------------------------------------------------------- |
| Conversation and messages                    | One MIND agent session per conversation, written as an append-only log                 |
| Working memory (`conversation` or `user`)    | A private MIND entry per conversation or user                                          |
| Conversation lists, steps and workflow state | A local cache adapter (`InMemoryStorageAdapter` by default; pass `cache` to change it) |

Reads come from the local cache. When a conversation is not in the cache, for example after a restart, the adapter loads it from MIND once.

## When MIND is unreachable

`onError` and `strict` are options of `MindStorageAdapter`, set where you create the adapter. They are not the agent's `hooks.onError`, which does not see these errors.

```ts
import { Memory } from "@voltagent/core";
import { MindStorageAdapter } from "@astramindapp/voltagent";

const storage = new MindStorageAdapter({
  strict: false, // default: keep running on the local cache and queue failed writes
  onError: (error, operation) => {
    // called for each MIND error, e.g. operation "mirror to MIND"; defaults to console.warn
    console.error(`MIND ${operation} failed:`, error);
  },
  maxPendingPerConversation: 1000, // queued writes kept per conversation while MIND is down
});

const memory = new Memory({ storage });

// before the process exits: stop starting new work, then wait for active agent calls to finish
let pending = await storage.flush(); // waits for queued writes in flight, then retries the queue
for (let attempt = 1; pending > 0 && attempt <= 5; attempt++) {
  await new Promise((resolve) => setTimeout(resolve, attempt * 2000)); // give MIND time to come back
  pending = await storage.flush();
}
if (pending > 0) {
  // MIND did not receive these writes; report them and do not treat this as a clean shutdown
  console.error(`${pending} MIND write(s) did not reach MIND`);
  process.exitCode = 1;
}
```

- **Default (`strict: false`):** the agent keeps answering from the local cache. A write that fails is queued in process memory and retried with the next write to the same conversation or working memory, or when you call `await storage.flush()`. Conversation events are retried in order. For working memory only the newest version is kept: once a newer version reaches MIND through the same adapter instance, an older queued one is dropped and never written over it. The check is per adapter instance: another instance for the same user, including one in another process, does not see it, and its older queued value can replace a newer one. `storage.pendingWrites` reports how many are waiting. Past `maxPendingPerConversation`, the oldest queued events are dropped and reported to `onError`. Working-memory deletes are not queued: if a delete fails, `onError` receives the error and the entry remains in MIND, so a later read can return the old content. Retry the delete yourself.
- **Queued writes are lost if the process exits before they reach MIND.** Call `await storage.flush()` on shutdown, after you stop starting new work and wait for active agent calls and storage operations to finish. `flush()` waits for writes already in the adapter's write queue, then retries the queue. It does not wait for an operation that is still loading the conversation from MIND or writing the local cache when `flush()` starts; that operation's write can reach the queue after `flush()` returns. `flush()` resolves to the number of writes still queued. If that is above 0, those writes did not reach MIND: call `flush()` again after a delay, as in the example; queued writes survive only while the process runs. If they still do not go through, report them instead of treating the shutdown as clean. After a restart the adapter can only restore what MIND received.
- **`strict: true`:** MIND errors are thrown to the caller and nothing is queued. A direct caller that retries a failed write sends it again. This applies when you call `Memory` or the adapter directly. Inside agent calls, VoltAgent's `MemoryManager.saveMessage` logs storage errors and does not rethrow them, so in strict mode a failed message write is neither queued nor retried, and the agent caller does not see the error. Use the default mode for agents.

Use `@astramindapp/voltagent` 0.1.3 or later. Earlier versions differ: 0.1.0 does not retry failed writes; in 0.1.1 a later `flush()` could write an older working-memory version back over a newer one; before 0.1.3, `flush()` did not wait for writes in flight, and in strict mode a retried message could resolve without being sent.

## Learn more

- [Package README](https://github.com/theastraway/mind-voltagent#readme) for all options
- [Working Memory](./working-memory.md)
- [Semantic Search](./semantic-search.md)
