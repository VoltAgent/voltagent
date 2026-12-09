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

// before the process exits
const pending = await storage.flush();
if (pending > 0) {
  console.error(`${pending} MIND write(s) still queued; they are lost if the process exits now`);
}
```

- **Default (`strict: false`):** the agent keeps answering from the local cache. A write that fails is queued in process memory and retried with the next write to the same conversation or working memory, or when you call `await storage.flush()`. Conversation events are retried in order. For working memory only the newest version is kept: once a newer version reaches MIND, an older queued one is dropped and never written over it. `storage.pendingWrites` reports how many are waiting. Past `maxPendingPerConversation`, the oldest queued events are dropped and reported to `onError`.
- **Queued writes are lost if the process exits before they reach MIND.** Call `await storage.flush()` on shutdown. It resolves to the number of writes still queued; if that is above 0, those writes did not reach MIND, so retry or report them instead of treating the shutdown as clean. After a restart the adapter can only restore what MIND received.
- **`strict: true`:** MIND errors are thrown to the caller and nothing is queued. This applies when you call `Memory` or the adapter directly. Inside agent calls, VoltAgent's `MemoryManager.saveMessage` logs storage errors and does not rethrow them, so in strict mode a failed message write is neither queued nor retried, and the agent caller does not see the error. Use the default mode for agents.

Retrying writes needs `@astramindapp/voltagent` 0.1.1 or later. Use 0.1.2 or later: in 0.1.1 an older working-memory version that failed could stay queued after a newer one was saved, and a later `flush()` wrote the older one back.

## Learn more

- [Package README](https://github.com/theastraway/mind-voltagent#readme) for all options
- [Working Memory](./working-memory.md)
- [Semantic Search](./semantic-search.md)
