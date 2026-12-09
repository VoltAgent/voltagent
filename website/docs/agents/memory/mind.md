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

Reads come from the local cache. When a conversation is not in the cache, for example after a restart, the adapter loads it from MIND once. If MIND cannot be reached, the agent keeps running on the cache and the error goes to `onError`; pass `strict: true` to throw instead.

## Learn more

- [Package README](https://github.com/theastraway/mind-voltagent#readme) for all options
- [Working Memory](./working-memory.md)
- [Semantic Search](./semantic-search.md)
