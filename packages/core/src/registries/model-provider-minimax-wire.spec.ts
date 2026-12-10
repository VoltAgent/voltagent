import { safeStringify } from "@voltagent/internal";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  globalThis.___voltagent_model_provider_registry = undefined;
});

describe("MiniMax compatible SDK defaults", () => {
  for (const [providerId, baseURL] of [
    ["minimax", "https://api.minimax.io/v1"],
    ["minimax-cn", "https://api.minimax.cn/v1"],
  ]) {
    for (const modelId of ["MiniMax-M3.1-Flash", "MiniMax-M4", "MiniMax-M3"]) {
      it(`preserves API thinking defaults for ${modelId} at ${baseURL}`, async () => {
        let request: Record<string, unknown> = {};
        vi.stubEnv("NODE_ENV", "production");
        vi.stubEnv("MINIMAX_API_KEY", "test-key");
        vi.stubEnv("MINIMAX_BASE_URL", "");
        vi.stubEnv("MINIMAX_CN_BASE_URL", "");
        vi.stubGlobal("fetch", async (url: RequestInfo | URL, init?: RequestInit) => {
          expect(String(url)).toBe(`${baseURL}/chat/completions`);
          expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-key");
          request = JSON.parse(init?.body as string);
          return new Response(
            safeStringify({
              id: "test",
              model: modelId,
              created: 1,
              choices: [
                {
                  index: 0,
                  message: { role: "assistant", content: "hello" },
                  finish_reason: "stop",
                },
              ],
              usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
            }),
            { headers: { "Content-Type": "application/json" } },
          );
        });
        const { ModelProviderRegistry } = await import("./model-provider-registry");
        const model = await ModelProviderRegistry.getInstance().resolveLanguageModel(
          `${providerId}/${modelId}`,
        );
        await model.doGenerate({
          prompt: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
        });
        expect(request.model).toBe(modelId);
        expect(request.thinking).toBeUndefined();
        expect(request.reasoning_effort).toBeUndefined();
        expect(request.service_tier).toBeUndefined();
        expect(request.reasoning_split).not.toBe(false);
      });
    }
  }
});
