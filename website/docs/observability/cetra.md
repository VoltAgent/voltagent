---
id: cetra
title: cetra Integration
sidebar_label: cetra
---

VoltAgent ships with an OpenTelemetry-based observability layer. You can export VoltAgent spans directly to [cetra](https://cetra.sh), an open-source (MIT core), OpenTelemetry-native LLM and agent observability platform that runs as a single Rust binary (local disk or S3) or on cetra Cloud.

cetra natively recognizes VoltAgent's `voltagent.*` span convention, capturing agent runs, model calls (with tokens and automatic cost calculation), tool executions, `userId`, and `conversationId` (session).

## Prerequisites

- Run cetra locally (`curl -fsSL https://cetra.sh/install.sh | sh && cetra serve`) or create a project on [cetra Cloud](https://app.cetra.sh/signup).
- Create an API key (`sk-cetra-...`) from your project settings and add it to `.env`:

```bash
OPENAI_API_KEY=your-openai-api-key
CETRA_API_KEY=sk-cetra-...
# Optional: set when self-hosting (defaults to cetra Cloud)
# CETRA_BASE_URL=http://localhost:8080
```

## Option 1: Using `@cetra-ai/sdk`

Install the cetra TypeScript SDK alongside VoltAgent:

```bash npm2yarn
npm install @cetra-ai/sdk
```

Initialize cetra with `useGlobalProvider: true` so VoltAgent's default observability uses cetra's tracer provider:

```typescript
import { createOpenAI } from "@ai-sdk/openai";
import { flush, init } from "@cetra-ai/sdk";
import { Agent, VoltAgent, createTool } from "@voltagent/core";
import { z } from "zod";

init({ apiKey: process.env.CETRA_API_KEY, useGlobalProvider: true });

const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
const weather = createTool({
  name: "get_weather",
  description: "Look up the weather for a city",
  parameters: z.object({ city: z.string() }),
  execute: async ({ city }) => ({ temperature_c: 18, city }),
});

const agent = new Agent({
  name: "weather-agent",
  instructions: "You are a weather assistant.",
  model: openai.chat("gpt-4o-mini"),
  tools: [weather],
});

new VoltAgent({ agents: { agent } });

await agent.generateText("What's the weather in Paris?", {
  maxSteps: 3,
  userId: "user-1",
  conversationId: "conv-1",
});

await flush();
```

`userId` maps to the trace user and `conversationId` maps to the trace session.

## Option 2: Plain OTLP/HTTP Exporter (No cetra SDK)

You can also attach a standard OpenTelemetry OTLP exporter directly to `VoltAgentObservability`:

```bash npm2yarn
npm install @opentelemetry/sdk-trace-base @opentelemetry/exporter-trace-otlp-proto
```

```typescript
import { Agent, VoltAgent, VoltAgentObservability } from "@voltagent/core";
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-base";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";

const baseUrl = process.env.CETRA_BASE_URL ?? "https://eu1.cetra.sh";

const cetraExporter = new OTLPTraceExporter({
  url: `${baseUrl}/v1/traces`,
  headers: {
    Authorization: `Bearer ${process.env.CETRA_API_KEY}`,
  },
});

const observability = new VoltAgentObservability({
  spanProcessors: [new BatchSpanProcessor(cetraExporter)],
});

const agent = new Agent({
  name: "my-voltagent-app",
  instructions: "A helpful assistant",
  model: "openai/gpt-4o-mini",
});

new VoltAgent({
  agents: { agent },
  observability,
});
```

## View Traces

Open your cetra project to inspect agent waterfalls, model token counts, tool inputs/outputs, and session timelines.

![cetra trace timeline waterfall](https://raw.githubusercontent.com/cetra-ai/cetra/main/assets/readme/hero-trace.png)

## Resources

- [cetra VoltAgent integration guide](https://cetra.sh/docs/integrations/voltagent/)
- [cetra documentation](https://cetra.sh/docs/)
- [cetra GitHub repository](https://github.com/cetra-ai/cetra)
