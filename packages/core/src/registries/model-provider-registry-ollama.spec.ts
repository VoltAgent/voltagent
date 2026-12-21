import { afterEach, expect, it, vi } from "vitest";
import { ModelProviderRegistry } from "./model-provider-registry";

const { createOllama } = vi.hoisted(() => ({
  createOllama: vi.fn(() => ({
    languageModel: (modelId: string) => ({ modelId }),
  })),
}));

vi.mock("@voltagent/internal", () => ({ safeStringify: vi.fn() }));
vi.mock("ollama-ai-provider-v2", () => ({ createOllama, ollama: undefined, default: undefined }));

afterEach(() => {
  vi.unstubAllEnvs();
  createOllama.mockClear();
  globalThis.___voltagent_model_provider_registry = undefined;
});

it.each([
  "http://ollama.example:11434",
  "http://ollama.example:11434/",
  "http://ollama.example:11434/api/",
])("uses OLLAMA_HOST=%s as the Ollama endpoint", async (host) => {
  vi.stubEnv("OLLAMA_HOST", host);

  const registry = ModelProviderRegistry.getInstance();
  await registry.resolveLanguageModel("ollama/qwen3:8b");

  expect(createOllama).toHaveBeenCalledWith({ baseURL: "http://ollama.example:11434/api" });
});

it("uses the SDK default when OLLAMA_HOST is unset", async () => {
  vi.stubEnv("OLLAMA_HOST", undefined);

  const registry = ModelProviderRegistry.getInstance();
  await registry.resolveLanguageModel("ollama/qwen3:8b");

  expect(createOllama).toHaveBeenCalledExactlyOnceWith();
});
