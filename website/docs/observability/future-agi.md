---
id: future-agi
title: Future AGI Integration
sidebar_label: Future AGI
---

VoltAgent ships with an OpenTelemetry-based observability layer. You can export spans to [Future AGI](https://futureagi.com), an open-source platform for evaluating and observing AI agents, with the `@traceai/voltagent` package. It adds a span processor to VoltAgent's observability pipeline.

## Prerequisites

- A [Future AGI](https://app.futureagi.com) account and an [API key and secret key](https://docs.futureagi.com/docs/admin-settings/api-keys).
- A basic VoltAgent application setup with `@voltagent/core` 2.11.0 or later (2.x), on Node.js 22 or later.

## Installation

Install the span processor and the Future AGI tracing core:

```bash npm2yarn
npm install @traceai/voltagent @traceai/fi-core
```

## Setup

### Configure VoltAgent

In your application (e.g., `src/index.ts`) import the observability class, the Future AGI tracer setup and the span processor:

```typescript
import { ProjectType, register } from "@traceai/fi-core";
import { FIVoltAgentSpanProcessor } from "@traceai/voltagent";
import { Agent, VoltAgent, VoltAgentObservability } from "@voltagent/core";
```

Create a Future AGI tracer provider and attach the processor to a `VoltAgentObservability` instance:

```typescript
const tracerProvider = register({
  projectName: process.env.FI_PROJECT_NAME,
  projectType: ProjectType.OBSERVE,
  // VoltAgent registers its own global tracer provider, so keep this one local.
  setGlobalTracerProvider: false,
});

const observability = new VoltAgentObservability({
  spanProcessors: [new FIVoltAgentSpanProcessor({ tracerProvider })],
});

const agent = new Agent({
  name: "my-voltagent-app",
  instructions: "A helpful assistant",
  model: "google/gemini-flash-latest",
});

const app = new VoltAgent({
  agents: { agent },
  observability,
});

const result = await agent.generateText("In one sentence, what is OpenTelemetry?");
console.log(result.text);

// Flush spans before the process exits.
await app.shutdown();
await tracerProvider.shutdown();
```

Keep `setGlobalTracerProvider: false`. If the Future AGI provider is global, VoltAgent's spans skip the processors in `spanProcessors`, including this one.

Add the required environment variables to your `.env` file:

```bash
GOOGLE_GENERATIVE_AI_API_KEY=your-api-key
FI_API_KEY=your-future-agi-api-key
FI_SECRET_KEY=your-future-agi-secret-key
FI_PROJECT_NAME=my-voltagent-app
```

### Run and View Traces

Run the script:

```bash
npx tsx --env-file=.env src/index.ts
```

In Future AGI, open **Observe**, then **Tracing**, and select the `my-voltagent-app` project. The trace shows the agent span with the model call nested under it, including the model name and token usage. If the agent calls a tool, the call appears as a tool span under the agent span.

## How it Works

- VoltAgent initializes a global OpenTelemetry tracer provider and runs every processor in `spanProcessors`.
- The `register()` call creates a separate Future AGI tracer provider that exports spans with your key pair.
- The `FIVoltAgentSpanProcessor` exports a mapped copy of each VoltAgent span. Agents, model calls, tools, memory operations and workflows get Future AGI span kinds, and token usage is recorded on model spans. VoltAgent's other processors, such as VoltOps, still receive the original spans.
- Prompts, answers, tool arguments and tool results are captured by default. Set both `FI_HIDE_INPUTS=true` and `FI_HIDE_OUTPUTS=true` to keep that content out of the exported copy.
- The processor needs `@voltagent/core` 2.11.0 or later in the 2.x line. It is tested on Node.js; edge runtimes are not tested.

## Learn More

- [Future AGI VoltAgent Guide](https://docs.futureagi.com/docs/integrations/traceai/voltagent): privacy settings, span mapping, and shutdown in serverless handlers.
- [@traceai/voltagent Source](https://github.com/future-agi/traceAI/tree/main/typescript/packages/traceai_voltagent): the processor's code and README (Apache-2.0).
- [Future AGI Observe](https://docs.futureagi.com/docs/observe): tracing, sessions, and evaluations in Future AGI.
