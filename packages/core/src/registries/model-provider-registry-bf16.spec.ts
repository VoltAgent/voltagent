import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelForProvider, ModelRouterModelId } from "./model-provider-types.generated";

let createOpenAICompatibleCalls: unknown[][] = [];
let requestedModelIds: string[] = [];

vi.mock("@voltagent/internal", async () => {
  const actual = await vi.importActual<typeof import("@voltagent/internal")>("@voltagent/internal");
  return {
    ...actual,
    safeStringify: actual.safeStringify,
  };
});

vi.mock("@ai-sdk/openai-compatible", () => ({
  createOpenAICompatible: (...args: unknown[]) => {
    createOpenAICompatibleCalls.push(args);
    return {
      languageModel: (modelId: string) => {
        requestedModelIds.push(modelId);
        return {
          modelId,
          specificationVersion: "v2",
          provider: "bf16",
        };
      },
      chatModel: (modelId: string) => {
        requestedModelIds.push(modelId);
        return {
          modelId,
          specificationVersion: "v2",
          provider: "bf16",
        };
      },
    };
  },
}));

describe("bf16.ai provider registry", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    createOpenAICompatibleCalls = [];
    requestedModelIds = [];
    (globalThis as Record<string, unknown>).___voltagent_model_provider_registry = undefined;
    process.env = {
      ...Object.fromEntries(
        Object.entries(originalEnv).filter(
          ([key]) => key !== "BF16_API_KEY" && key !== "BF16_BASE_URL",
        ),
      ),
      NODE_ENV: "production",
    };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    (globalThis as Record<string, unknown>).___voltagent_model_provider_registry = undefined;
  });

  it("should list bf16 as a registered provider", async () => {
    const { ModelProviderRegistry } = await import("./model-provider-registry");
    const registry = ModelProviderRegistry.getInstance();

    expect(registry.listProviders()).toContain("bf16");
  });

  it("should load bf16 provider via @ai-sdk/openai-compatible with default base URL", async () => {
    process.env.BF16_API_KEY = "test-bf16-key";

    const routerModelId: ModelRouterModelId = "bf16/deepseek/deepseek-v4.1-flash-uncensored";
    const { ModelProviderRegistry } = await import("./model-provider-registry");
    const registry = ModelProviderRegistry.getInstance();
    const model = await registry.resolveLanguageModel(routerModelId);

    expect(model).toBeDefined();
    expect(createOpenAICompatibleCalls).toHaveLength(1);

    const config = createOpenAICompatibleCalls[0][0] as Record<string, unknown>;
    expect(config.name).toBe("bf16");
    expect(config.baseURL).toBe("https://api.bf16.ai/v1");
    expect(config.apiKey).toBe("test-bf16-key");
    expect(config.supportsStructuredOutputs).toBe(true);
    expect(requestedModelIds).toEqual(["deepseek/deepseek-v4.1-flash-uncensored"]);
  });

  it("should support BF16_BASE_URL override", async () => {
    process.env.BF16_API_KEY = "test-bf16-key";
    process.env.BF16_BASE_URL = "https://custom.bf16.example/v1";

    const { ModelProviderRegistry } = await import("./model-provider-registry");
    const registry = ModelProviderRegistry.getInstance();
    await registry.resolveLanguageModel("bf16/qwen/qwen4-35b-a3b-uncensored");

    expect(createOpenAICompatibleCalls).toHaveLength(1);
    const config = createOpenAICompatibleCalls[0][0] as Record<string, unknown>;
    expect(config.name).toBe("bf16");
    expect(config.baseURL).toBe("https://custom.bf16.example/v1");
  });

  it("should throw if BF16_API_KEY is not set", async () => {
    const { ModelProviderRegistry } = await import("./model-provider-registry");
    const registry = ModelProviderRegistry.getInstance();

    await expect(
      registry.resolveLanguageModel("bf16/deepseek/deepseek-v4.1-flash-uncensored"),
    ).rejects.toThrow(/BF16_API_KEY/);
  });

  it("should resolve all bf16.ai catalog models preserving vendor-prefixed model IDs", async () => {
    process.env.BF16_API_KEY = "test-bf16-key";

    const modelIds: readonly ModelForProvider<"bf16">[] = [
      "deepseek/deepseek-v4.1-flash-uncensored",
      "deepseek/deepseek-v4.1-flash-uncensored-fast",
      "moonshotai/kimi-k3.1-pro-uncensored",
      "qwen/qwen4-35b-a3b-uncensored",
      "zai-org/glm-5.3-flash-uncensored",
      "zai-org/glm-5.3-uncensored",
      "zai-org/glm-5.4-uncensored",
    ];

    const { ModelProviderRegistry } = await import("./model-provider-registry");
    const registry = ModelProviderRegistry.getInstance();

    for (const modelId of modelIds) {
      const model = await registry.resolveLanguageModel(`bf16/${modelId}`);
      expect(model).toBeDefined();
    }

    expect(requestedModelIds).toEqual(modelIds);
  });
});
