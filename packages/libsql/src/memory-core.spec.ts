import { createClient } from "@libsql/client";
import { createPinoLogger } from "@voltagent/logger";
import type { UIMessage } from "ai";
import { expect, it } from "vitest";
import { LibSQLMemoryCore } from "./memory-core";

it("returns the last messages of a batch in insertion order", async ({ onTestFinished }) => {
  const url = "file::memory:";
  const client = createClient({ url });
  onTestFinished(() => client.close());
  const memory = new LibSQLMemoryCore(client, url, {}, createPinoLogger({ name: "memory" }));
  const { id, userId } = await memory.createConversation({
    id: "contributing",
    resourceId: "voltagent",
    userId: "developer",
    title: "Development commands",
    metadata: {},
  });

  const messages: UIMessage[] = ["pnpm install", "pnpm build:all", "pnpm test:all"].map((text) => ({
    id: text,
    role: "user",
    parts: [{ type: "text", text }],
  }));
  await memory.addMessages(messages, userId, id);

  const recent = await memory.getMessages(userId, id, { limit: 2 });
  expect(recent.map((m) => m.id)).toEqual(["pnpm build:all", "pnpm test:all"]);

  await memory.addMessage(messages[0], userId, id);
  const history = await memory.getMessages(userId, id);
  expect(history.map((m) => m.id)).toEqual(messages.map((m) => m.id));
});
