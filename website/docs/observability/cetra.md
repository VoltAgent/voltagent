---
id: cetra
title: cetra Integration
sidebar_label: cetra
---

VoltAgent ships with an OpenTelemetry-based observability layer. You can export VoltAgent spans directly to [cetra](https://cetra.sh), an open-source (MIT core), OpenTelemetry-native LLM and agent observability platform that runs as a single Rust binary (local disk or S3) or on cetra Cloud.

cetra recognizes VoltAgent's spans and records agent runs, model calls (with token counts and cost), tool executions, and the user and conversation of each run. VoltAgent writes the `userId` and `conversationId` options of a call as the `user.id` and `conversation.id` span attributes, which cetra shows as the trace's user and session.

## Prerequisites

- Run cetra locally (`curl -fsSL https://cetra.sh/install.sh | sh && cetra serve`) or create a project on [cetra Cloud](https://app.cetra.sh/signup).
- Create an API key (`sk-cetra-...`) from your project settings and add it to `.env`:

```bash
OPENAI_API_KEY=your-openai-api-key
CETRA_API_KEY=sk-cetra-...
# cetra Cloud. When self-hosting, use http://localhost:8080 (the default when unset).
CETRA_BASE_URL=https://eu1.cetra.sh
```

## Option 1: Using `@cetra-ai/sdk`

The cetra TypeScript SDK requires Node.js 22.12 or newer. Install it alongside VoltAgent:

```bash npm2yarn
npm install @cetra-ai/sdk
```

Initialize cetra with `useGlobalProvider: true` so VoltAgent's default observability uses cetra's tracer provider. In this mode cetra exports only the spans that its default filter recognizes as LLM spans, and VoltAgent's tool spans are not among them, so pass an `exportFilter` that also keeps the spans of VoltAgent's tracer (`@voltagent/core`):

```typescript
import { createOpenAI } from "@ai-sdk/openai";
import { flush, init } from "@cetra-ai/sdk";
import { Agent, VoltAgent, createTool } from "@voltagent/core";
import { z } from "zod";

init({
  apiKey: process.env.CETRA_API_KEY,
  useGlobalProvider: true,
  // Keep VoltAgent's spans, the AI SDK's spans and cetra's own spans.
  exportFilter: (span) => {
    const scope = span.instrumentationScope.name;
    return scope.startsWith("@voltagent/") || scope === "ai" || scope === "cetra";
  },
});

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
// VoltAgent keeps the process alive after the run, so exit explicitly.
process.exit(0);
```

`userId` becomes the trace's user and `conversationId` its session.

## Option 2: Plain OTLP/HTTP Exporter (No cetra SDK)

You can also attach a standard OpenTelemetry OTLP exporter directly to `VoltAgentObservability`:

```bash npm2yarn
npm install @opentelemetry/sdk-trace-base @opentelemetry/exporter-trace-otlp-proto
```

```typescript
import { Agent, VoltAgent, VoltAgentObservability } from "@voltagent/core";
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-base";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";

const baseUrl = process.env.CETRA_BASE_URL ?? "http://localhost:8080";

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

The model call span records only the token counts of the run's last step. When a run calls tools, the earlier steps are not counted, so the cost shown for multi-step runs is lower than the actual cost.

![cetra trace timeline waterfall](https://raw.githubusercontent.com/cetra-ai/cetra/main/assets/readme/hero-trace.png)

## Resources

- [cetra VoltAgent integration guide](https://cetra.sh/docs/integrations/voltagent/)
- [cetra documentation](https://cetra.sh/docs/)
- [cetra GitHub repository](https://github.com/cetra-ai/cetra)
