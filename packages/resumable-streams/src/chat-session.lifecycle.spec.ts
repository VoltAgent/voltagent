import type { ResumableStreamAdapter } from "@voltagent/core";
import { UI_MESSAGE_STREAM_HEADERS } from "ai";
import { describe, expect, it, vi } from "vitest";
import { createResumableChatSession } from "./chat-session";

const context = { conversationId: "conversation-1", userId: "user-1", agentId: "agent-1" };

function makeAdapter() {
  let active: string | null = null;
  return {
    createStream: vi.fn<ResumableStreamAdapter["createStream"]>(async () => {
      active = "own-stream";
      return active;
    }),
    getActiveStreamId: vi.fn(async () => active),
    resumeStream: vi.fn(
      async (_streamId: string) =>
        new ReadableStream<string>({
          start(controller) {
            controller.enqueue('data: {"type":"text-delta","id":"text-1","delta":"hello"}\n\n');
            controller.close();
          },
        }),
    ),
    clearActiveStream: vi.fn<ResumableStreamAdapter["clearActiveStream"]>(async ({ streamId }) => {
      if (!streamId || streamId === active) {
        active = null;
      }
    }),
    setActive(streamId: string) {
      active = streamId;
    },
  };
}

describe("resumable chat session finish", () => {
  it("clears its stream when registration completes after finish", async () => {
    const adapter = makeAdapter();
    let register = () => {};
    adapter.createStream.mockImplementationOnce(
      () =>
        new Promise<string>((resolve) => {
          register = () => {
            adapter.setActive("own-stream");
            resolve("own-stream");
          };
        }),
    );
    const session = createResumableChatSession({ adapter, ...context });
    const persistence = session.consumeSseStream({ stream: new ReadableStream() });

    await session.onFinish();
    register();
    await persistence;

    expect(adapter.clearActiveStream).toHaveBeenCalledExactlyOnceWith({
      ...context,
      streamId: "own-stream",
    });
    expect(await adapter.getActiveStreamId()).toBeNull();
  });

  it("preserves the replacement stream if registration fails", async () => {
    const adapter = makeAdapter();
    const session = createResumableChatSession({ adapter, ...context });
    adapter.createStream.mockRejectedValueOnce(new Error("Stream store unavailable"));
    adapter.setActive("replacement-stream");

    await session.consumeSseStream({ stream: new ReadableStream() });
    await session.onFinish();

    expect(adapter.clearActiveStream).not.toHaveBeenCalled();
    expect(await adapter.getActiveStreamId()).toBe("replacement-stream");
  });

  it("preserves the replacement stream if pending registration fails after finish", async () => {
    const adapter = makeAdapter();
    let failRegistration = () => {};
    adapter.createStream.mockImplementationOnce(
      () =>
        new Promise<string>((_resolve, reject) => {
          failRegistration = () => reject(new Error("Stream store unavailable"));
        }),
    );
    const session = createResumableChatSession({ adapter, ...context });
    const persistence = session.consumeSseStream({ stream: new ReadableStream() });
    adapter.setActive("replacement-stream");

    await session.onFinish();
    failRegistration();
    await persistence;

    expect(adapter.clearActiveStream).not.toHaveBeenCalled();
    expect(await adapter.getActiveStreamId()).toBe("replacement-stream");
  });

  it("scopes finish to its own registered stream after reading a replacement", async () => {
    const adapter = makeAdapter();
    const session = createResumableChatSession({ adapter, ...context });
    await session.consumeSseStream({ stream: new ReadableStream() });
    adapter.setActive("replacement-stream");

    const resume = await session.resumeResponse();
    expect(resume.headers.get("Content-Type")).toBe(UI_MESSAGE_STREAM_HEADERS["content-type"]);
    expect(await resume.text()).toContain('"delta":"hello"');
    expect(adapter.resumeStream).toHaveBeenCalledWith("replacement-stream");
    await session.onFinish();

    expect(adapter.clearActiveStream).toHaveBeenCalledExactlyOnceWith({
      ...context,
      streamId: "own-stream",
    });
    expect(await adapter.getActiveStreamId()).toBe("replacement-stream");
  });

  it("clears the registered stream when registration finishes first", async () => {
    const adapter = makeAdapter();
    const session = createResumableChatSession({ adapter, ...context });

    await session.consumeSseStream({ stream: new ReadableStream() });
    await session.onFinish();

    expect(adapter.clearActiveStream).toHaveBeenCalledExactlyOnceWith({
      ...context,
      streamId: "own-stream",
    });
    expect((await session.resumeResponse()).status).toBe(204);
  });
});
