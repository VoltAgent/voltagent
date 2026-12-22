---
"@voltagent/core": patch
---

Add Eden AI as a built-in model provider. Eden AI is an OpenAI-compatible LLM gateway, so it is registered through the shared `@ai-sdk/openai-compatible` adapter and reached with `edenai/<model>` ids (e.g. `edenai/gpt-4o-mini`), where the model part is the `id` that `GET /v3/models` returns. Reads `EDENAI_API_KEY` and defaults to `https://api.edenai.run/v3`, with `EDENAI_BASE_URL` supported for the EU endpoint.
