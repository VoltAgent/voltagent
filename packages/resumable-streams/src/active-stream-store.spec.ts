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
    let release = () => {};
    compareAndDelete.mockImplementationOnce(async (key, expectedValue) => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      if (values.get(key) === expectedValue) {
        values.delete(key);
      }
    });

    const store = (await createStore({
      keyPrefix,
      publisher: { ...publisher, compareAndDelete },
      subscriber,
    })) as ActiveStreamStore;
    await store.setActiveStreamId(context, "old");

    const clearing = store.clearActiveStream({ ...context, streamId: "old" });
    await store.setActiveStreamId(context, "new");
    release();
    await clearing;

    expect(compareAndDelete).toHaveBeenCalledExactlyOnceWith(activeKey, "old");
    expect(publisher.get).not.toHaveBeenCalled();
    expect(await store.getActiveStreamId(context)).toBe("new");
    await store.clearActiveStream({ ...context, streamId: "new" });
    expect(await store.getActiveStreamId(context)).toBeNull();
  });

  it("retains a matching-ID check and expiry fallback for existing custom publishers", async () => {
    const { publisher, subscriber } = customBackend();
    const store = (await createResumableStreamGenericStore({
      keyPrefix,
      publisher,
      subscriber,
    })) as ActiveStreamStore;
    await store.setActiveStreamId(context, "new");

    await store.clearActiveStream({ ...context, streamId: "old" });
    expect(publisher.set).toHaveBeenCalledTimes(1);
    expect(await store.getActiveStreamId(context)).toBe("new");

    await store.clearActiveStream({ ...context, streamId: "new" });
    expect(publisher.set).toHaveBeenLastCalledWith(activeKey, "", { EX: 1 });
    expect(await store.getActiveStreamId(context)).toBeNull();
  });
});
