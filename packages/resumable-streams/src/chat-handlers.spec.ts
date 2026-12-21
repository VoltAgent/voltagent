import { Agent, type ResumableStreamAdapter } from "@voltagent/core";
import { MockLanguageModelV3, simulateReadableStream } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { createResumableChatHandlers } from "./chat-handlers";

describe("resumable chat handlers", () => {
  it("keeps delivering SSE while registration is pending and clears the late stream", async () => {
    const agent = new Agent({
      id: "agent-1",
      name: "Resume test",
      instructions: "Respond in text.",
      model: new MockLanguageModelV3({
        doStream: async () => ({
          stream: simulateReadableStream({
            chunks: [
              { type: "text-start", id: "text-1" },
              { type: "text-delta", id: "text-1", delta: "hello" },
              { type: "text-end", id: "text-1" },
              {
                type: "finish",
                finishReason: { unified: "stop", raw: undefined },
                usage: {
                  inputTokens: {
                    total: 1,
                    noCache: 1,
                    cacheRead: undefined,
                    cacheWrite: undefined,
                  },
                  outputTokens: { total: 1, text: 1, reasoning: undefined },
                },
              },
            ],
          }),
        }),
      }),
    });
    let register = () => {};
    let active: string | null = null;
    const adapter = {
      createStream: vi.fn<ResumableStreamAdapter["createStream"]>(
        () =>
          new Promise<string>((resolve) => {
            register = () => {
              active = "own-stream";
              resolve("own-stream");
            };
          }),
      ),
      getActiveStreamId: vi.fn(async () => active),
      resumeStream: vi.fn(async () => null),
      clearActiveStream: vi.fn<ResumableStreamAdapter["clearActiveStream"]>(
        async ({ streamId }) => {
          if (!streamId || streamId === active) {
            active = null;
          }
        },
      ),
    };
    const { POST, GET } = createResumableChatHandlers({ agent, adapter });
    const response = await POST(
      new Request("http://localhost/chat", {
        method: "POST",
        body: '{"input":"hello","options":{"conversationId":"conversation-1","userId":"user-1"}}',
      }),
    );

    try {
      expect(response.status).toBe(200);
      expect(await response.text()).toContain('"delta":"hello"');
      expect(adapter.createStream).toHaveBeenCalledOnce();
      // Only the initial reset may clear without a stream ID.
      expect(adapter.clearActiveStream).toHaveBeenCalledOnce();
    } finally {
      register();
    }

    await vi.waitFor(() =>
      expect(adapter.clearActiveStream).toHaveBeenLastCalledWith({
        conversationId: "conversation-1",
        userId: "user-1",
        agentId: "agent-1",
        streamId: "own-stream",
      }),
    );
    const resumeRequest = new Request("http://localhost/chat/stream?userId=user-1");
    expect((await GET(resumeRequest, { params: { id: "conversation-1" } })).status).toBe(204);
    expect(adapter.resumeStream).not.toHaveBeenCalled();
  }, 3000);
});
