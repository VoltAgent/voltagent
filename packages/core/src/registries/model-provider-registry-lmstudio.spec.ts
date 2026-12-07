import { afterEach, expect, it, vi } from "vitest";
import { ModelProviderRegistry } from "./model-provider-registry";

const { createOpenAICompatible } = vi.hoisted(() => ({
  createOpenAICompatible: vi.fn(() => ({
    languageModel: (modelId: string) => ({ modelId }),
  })),
}));

vi.mock("@voltagent/internal", () => ({ safeStringify: vi.fn() }));
vi.mock("@ai-sdk/openai-compatible", () => ({ createOpenAICompatible }));

afterEach(() => {
  vi.unstubAllEnvs();
  createOpenAICompatible.mockClear();
  globalThis.___voltagent_model_provider_registry = undefined;
});

it.each([undefined, "test-token"])("resolves LM Studio with API token %s", async (apiKey) => {
  vi.stubEnv("LMSTUDIO_API_KEY", apiKey);
  const baseURL = "http://localhost:2345/v1";
  vi.stubEnv("LMSTUDIO_BASE_URL", baseURL);

  const model =
    await ModelProviderRegistry.getInstance().resolveLanguageModel("lmstudio/local-model");

  expect(model).toMatchObject({ modelId: "local-model" });
  expect(createOpenAICompatible).toHaveBeenCalledExactlyOnceWith({
    name: "lmstudio",
    baseURL,
    apiKey,
    supportsStructuredOutputs: true,
  });
});
