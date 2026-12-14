---
id: agnost
title: Agnost AI Integration
sidebar_label: Agnost AI
---

VoltAgent ships with an OpenTelemetry-based observability layer. You can export spans directly to [Agnost AI](https://agnost.ai) using standard OpenTelemetry packages, with no additional wrapper. Agnost AI groups VoltAgent traces into users and conversations and shows where agents fail in production, such as failed tool calls, slow responses, and frustrated users.

## Prerequisites

- An [Agnost AI](https://app.agnost.ai) account. Copy the **Project ID** from **Settings > General**.
- A basic VoltAgent application setup.

## Installation

Install the OpenTelemetry SDK and OTLP protobuf exporter:

```bash npm2yarn
npm install @opentelemetry/sdk-trace@^2.12 @opentelemetry/exporter-trace-otlp-proto@^0.223
```

Keep these packages on the OpenTelemetry JS 2.x line so they share the `@opentelemetry/api` version that VoltAgent uses.

The complete example below also uses `zod` for the tool schema and the Hono server provider. Install them if your application does not have them yet:

```bash npm2yarn
npm install zod @voltagent/server-hono
```

If your application uses another server provider, such as `@voltagent/server-elysia`, keep your existing server import and `server` option in place of `honoServer()`.

## Setup

### Configure VoltAgent

In your application (e.g., `src/index.ts`) import the observability class and the OpenTelemetry packages:

```typescript
import { Agent, VoltAgent, VoltAgentObservability, createTool } from "@voltagent/core";
import { honoServer } from "@voltagent/server-hono";
import { z } from "zod";
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
```

Create a `VoltAgentObservability` instance and attach the Agnost AI exporter:

```typescript
const agnostExporter = new OTLPTraceExporter({
  url: "https://otel.agnost.ai/v1/traces",
  headers: {
    "X-Agnost-Project-ID": process.env.AGNOST_PROJECT_ID!,
  },
});

const observability = new VoltAgentObservability({
  spanProcessors: [new BatchSpanProcessor({ exporter: agnostExporter })],
});

const getWeather = createTool({
  name: "get_weather",
  description: "Get the current weather for a city",
  parameters: z.object({
    city: z.string().describe("The city to get the weather for"),
  }),
  execute: async ({ city }) => ({ city, temperature: 18, condition: "Cloudy" }),
});

const agent = new Agent({
  name: "my-voltagent-app",
  instructions: "A helpful assistant",
  model: "openai/gpt-4o-mini",
  tools: [getWeather],
});

new VoltAgent({
  agents: { agent },
  server: honoServer(),
  observability,
});
```

If you already use `VoltAgentObservability` with other exporters, add the Agnost AI `BatchSpanProcessor` to the existing `spanProcessors` array. Keep the rest of your `VoltAgent` options, such as `server`, as they are.

Add the required environment variables to your `.env` file:

```bash
OPENAI_API_KEY=your-api-key
AGNOST_PROJECT_ID=your-project-id
```

### Pass user and conversation IDs

Pass `userId` and `conversationId` on each call. VoltAgent sets them on every span, and Agnost AI uses them to group runs into users and conversations:

```typescript
const result = await agent.generateText("What's the weather in Berlin?", {
  userId: "user-42",
  conversationId: "conv-abc123",
});
```

In a short-lived script, call `await observability.forceFlush()` before the process exits so the batched spans are sent.

### Run and View Traces

Start the VoltAgent development server:

```bash
npm run dev
```

Interact with your agent via the [VoltAgent Console](https://console.voltagent.dev), then open [app.agnost.ai](https://app.agnost.ai) to see the conversation, its agent and model calls, and each tool call.

## How it Works

- VoltAgent initializes a global OpenTelemetry tracer provider.
- The standard `OTLPTraceExporter` sends spans to Agnost AI's `/v1/traces` endpoint via OTLP/HTTP (protobuf). The `X-Agnost-Project-ID` header routes them to your project.
- Agnost AI reads the `user.id` and `conversation.id` attributes VoltAgent sets on each span, so runs with the same `conversationId` appear as one conversation.
- Agent, LLM, and tool spans arrive as events with their inputs, outputs, latency, and errors.

## Learn More

- [Agnost AI VoltAgent Guide](https://docs.agnost.ai/voltagent): Full setup guide, including the Agnost AI SDK option.
- [Agnost AI Documentation](https://docs.agnost.ai): Conversations, events, patterns, and alerts.
