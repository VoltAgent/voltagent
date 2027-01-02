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
  globalThis.___voltagent_model_provider_registry?.stopAutoRefresh();
  globalThis.___voltagent_model_provider_registry = undefined;
});

it.each([
  ["http://ollama.example:11434", "http://ollama.example:11434/api"],
  ["http://ollama.example:11434/", "http://ollama.example:11434/api"],
  ["http://ollama.example:11434/api/", "http://ollama.example:11434/api"],
  ["https://ollama.example:11434", "https://ollama.example:11434/api"],
  ["0.0.0.0:11434", "http://0.0.0.0:11434/api"],
  ["0.0.0.0:11434/", "http://0.0.0.0:11434/api"],
  ["0.0.0.0:11434/api", "http://0.0.0.0:11434/api"],
  ["0.0.0.0", "http://0.0.0.0:11434/api"],
  ["localhost/api", "http://localhost:11434/api"],
  ["[::1]", "http://[::1]:11434/api"],
  [":11434", "http://127.0.0.1:11434/api"],
  ["ollama.example:80", "http://ollama.example:80/api"],
  ["http://ollama.example", "http://ollama.example/api"],
])("uses OLLAMA_HOST=%s as %s", async (host, expectedBaseURL) => {
  vi.stubEnv("OLLAMA_HOST", host);

  const registry = ModelProviderRegistry.getInstance();
  await registry.resolveLanguageModel("ollama/qwen3:8b");

  expect(createOllama).toHaveBeenCalledWith({ baseURL: expectedBaseURL });
});

it.each([undefined, "", "   "])("uses the SDK default when OLLAMA_HOST is %j", async (host) => {
  vi.stubEnv("OLLAMA_HOST", host);

  const registry = ModelProviderRegistry.getInstance();
  await registry.resolveLanguageModel("ollama/qwen3:8b");

  expect(createOllama).toHaveBeenCalledExactlyOnceWith();
});
