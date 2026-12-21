import { describe, expect, it, vi } from "vitest";
import {
  createResumableStreamGenericStore,
  createResumableStreamMemoryStore,
  createResumableStreamRedisStore,
} from "./resumable-streams";
import type { ResumableStreamActiveStore, ResumableStreamStore } from "./types";

const context = { userId: "user-1", conversationId: "conversation-1" };
const keyPrefix = "test";
const activeKey = "test:active:user-1-conversation-1";
type ActiveStreamStore = ResumableStreamStore & ResumableStreamActiveStore;

function customBackend() {
  const values = new Map<string, string>();
  const publisher = {
    async connect() {},
    async publish() {},
    async incr() {
      return 0;
    },
    get: vi.fn(async (key: string) => values.get(key) ?? null),
    set: vi.fn(async (key: string, value: string, _options?: { EX?: number }) => {
      values.set(key, value);
      return "OK";
    }),
  };
  return {
    values,
    publisher,
    subscriber: {
      async connect() {},
      async subscribe() {},
      async unsubscribe() {},
    },
  };
}

describe("active resumable stream pointers", () => {
  it("keeps a replacement written before awaiting memory-store cleanup", async () => {
    const store = (await createResumableStreamMemoryStore({ keyPrefix })) as ActiveStreamStore;
    await store.setActiveStreamId(context, "old");

    const clearing = store.clearActiveStream({ ...context, streamId: "old" });
    await store.setActiveStreamId(context, "new");
    await clearing;

    expect(await store.getActiveStreamId(context)).toBe("new");
    await store.clearActiveStream({ ...context, streamId: "old" });
    expect(await store.getActiveStreamId(context)).toBe("new");
    await store.clearActiveStream({ ...context, streamId: "new" });
    expect(await store.getActiveStreamId(context)).toBeNull();
  });

  it.each([
    ["generic", createResumableStreamGenericStore],
    ["Redis", createResumableStreamRedisStore],
  ] as const)("uses the supplied %s publisher's atomic operation", async (_name, createStore) => {
    const { publisher, subscriber, values } = customBackend();
    const compareAndDelete = vi.fn(async (key: string, expectedValue: string) => {
      if (values.get(key) === expectedValue) {
        values.delete(key);
      }
    });
    const evaluate = vi.fn();
    let release = () => {};
    compareAndDelete.mockImplementationOnce(async (key, expectedValue) => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      if (values.get(key) === expectedValue) {
        values.delete(key);
      }
    });

    const customPublisher = {
      ...publisher,
      compareAndDelete,
      eval: evaluate,
      isOpen: true,
      isReady: true,
    };
    const store = (await createStore({
      keyPrefix,
      publisher: customPublisher,
      subscriber,
    })) as ActiveStreamStore;
    await store.setActiveStreamId(context, "old");

    const clearing = store.clearActiveStream({ ...context, streamId: "old" });
    await store.setActiveStreamId(context, "new");
    release();
    await clearing;

    expect(compareAndDelete).toHaveBeenCalledExactlyOnceWith(activeKey, "old");
    expect(evaluate).not.toHaveBeenCalled();
    expect(publisher.get).not.toHaveBeenCalled();
    expect(await store.getActiveStreamId(context)).toBe("new");
    await store.clearActiveStream({ ...context, streamId: "new" });
    expect(await store.getActiveStreamId(context)).toBeNull();
  });

  it("atomically clears a matching stream with a supplied Node Redis client", async () => {
    const { publisher, subscriber, values } = customBackend();
    let release = () => {};
    const pendingReplacement = new Promise<void>((resolve) => {
      release = resolve;
    });
    const evaluate = vi.fn(
      async (
        _script: string,
        { keys, arguments: args }: { keys: [string]; arguments: [string] },
      ) => {
        await pendingReplacement;
        const [key] = keys;
        if (values.get(key) === args[0]) {
          values.delete(key);
        }
      },
    );
    const redisPublisher = { ...publisher, eval: evaluate, isOpen: true, isReady: true };
    const store = (await createResumableStreamRedisStore({
      keyPrefix,
      publisher: redisPublisher,
      subscriber,
    })) as ActiveStreamStore;
    await store.setActiveStreamId(context, "old");

    const clearing = store.clearActiveStream({ ...context, streamId: "old" });
    await store.setActiveStreamId(context, "new");
    release();
    await clearing;

    expect(values.get(activeKey)).toBe("new");
    expect(evaluate).toHaveBeenCalledExactlyOnceWith(expect.any(String), {
      keys: [activeKey],
      arguments: ["old"],
    });
    expect(evaluate.mock.calls[0]?.[0].replace(/\s+/g, " ")).toContain(
      'if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("DEL", KEYS[1])',
    );
    expect(publisher.get).not.toHaveBeenCalled();
    await store.clearActiveStream({ ...context, streamId: "new" });
    expect(await store.getActiveStreamId(context)).toBeNull();
  });

  it.each([
    ["generic", createResumableStreamGenericStore],
    ["Redis", createResumableStreamRedisStore],
  ] as const)(
    "keeps the compatibility path for %s publisher adapters",
    async (_name, createStore) => {
      const { publisher, subscriber } = customBackend();
      const evaluate = vi.fn();
      const customPublisher = { ...publisher, eval: evaluate };
      const store = (await createStore({
        keyPrefix,
        publisher: customPublisher,
        subscriber,
      })) as ActiveStreamStore;
      await store.setActiveStreamId(context, "new");

      await store.clearActiveStream({ ...context, streamId: "old" });
      expect(publisher.set).toHaveBeenCalledTimes(1);
      expect(await store.getActiveStreamId(context)).toBe("new");

      await store.clearActiveStream({ ...context, streamId: "new" });
      expect(publisher.set).toHaveBeenLastCalledWith(activeKey, "", { EX: 1 });
      expect(await store.getActiveStreamId(context)).toBeNull();
      expect(evaluate).not.toHaveBeenCalled();
    },
  );
});
