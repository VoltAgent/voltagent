# Streaming

Workflow streaming provides real-time visibility into workflow execution through event emission and token usage tracking.

## Stream Events

Every workflow execution emits a stream of events. Each event follows this structure:

```typescript
interface WorkflowStreamEvent {
  type: string; // Event type identifier
  executionId: string; // Workflow execution ID
  from: string; // Source step ID or name
  input?: Record<string, any>; // Input data for the step
  output?: Record<string, any>; // Output data from the step
  status: "pending" | "running" | "success" | "error" | "suspended";
  context?: Record<string, any>; // Context from workflow
  timestamp: string; // ISO 8601 timestamp
  stepIndex?: number; // Current step index
  stepType?: string; // Type of step (agent, func, etc.)
  metadata?: Record<string, any>; // Additional event metadata
  error?: any; // Error details if status is "error"
}
```

### Event Types

Workflows emit these event types during execution:

| Event Type           | Source     | When Emitted                   |
| -------------------- | ---------- | ------------------------------ |
| `workflow-start`     | Workflow   | Before first step executes     |
| `workflow-complete`  | Workflow   | After final step completes     |
| `workflow-cancelled` | Workflow   | When workflow is cancelled     |
| `workflow-error`     | Workflow   | When workflow fails            |
| `workflow-suspended` | Workflow   | When workflow suspends         |
| `step-start`         | Step       | Before step executes           |
| `step-complete`      | Step       | After step succeeds            |
| `step-error`         | Step       | When step fails                |
| `step-suspend`       | Step       | When step suspends             |
| Custom events        | Writer API | When you call `writer.write()` |

### Consuming the Stream

VoltAgent provides five methods for workflow execution:

- `.stream()` - Real-time execution with event streaming
- `.run()` - Standard execution without streaming
- `.startAsync()` - Fire-and-forget execution (returns immediately)
- `.timeTravel()` - Deterministic replay from a historical execution step
- `.timeTravelStream()` - Real-time streaming replay from a historical execution step

```typescript
// Method 1: Stream execution for real-time events
const stream = workflow.stream(input);

// Iterate through events as they happen
for await (const event of stream) {
  switch (event.type) {
    case "step-start":
      console.log(`Starting ${event.from} at ${event.timestamp}`);
      break;
    case "step-complete":
      console.log(`Completed ${event.from}:`, event.output);
      break;
    case "workflow-suspended":
      console.log(`Workflow suspended: ${event.metadata?.reason}`);
      break;
    default:
      console.log(`Event: ${event.type} from ${event.from}`);
  }
}

// Get the final result (promise-based)
const result = await stream.result;
console.log("Final result:", result);

// Method 2: Standard execution without streaming
const execution = await workflow.run(input);
console.log("Result:", execution.result);

// Method 3: Fire-and-forget execution
const started = await workflow.startAsync(input);
console.log("Started execution:", started.executionId);

// Later, inspect status/output from workflow memory
const state = await workflow.memory.getWorkflowState(started.executionId);
console.log("Current status:", state?.status);

// Method 4: Deterministic replay from a historical run (non-streaming)
const sourceExecution = await workflow.run(input);
const replayExecution = await workflow.timeTravel({
  executionId: sourceExecution.executionId,
  stepId: "step-2",
});
console.log("Replay status:", replayExecution.status);
console.log("Replay result:", replayExecution.result);

// Method 5: Stream a deterministic replay from a historical run
const replayStream = workflow.timeTravelStream({
  executionId: sourceExecution.executionId,
  stepId: "step-2", // Replay starts from this step
});

for await (const event of replayStream) {
  console.log("Replay event:", event.type, event.from);
}

const replayResult = await replayStream.result;
console.log("Replay result:", replayResult);
```

### Observer and Watch APIs

`WorkflowStreamResult` also exposes observer-style APIs that do not consume the main async iterator:

- `watch(cb)` - Subscribe with a callback and get an unsubscribe function
- `watchAsync(cb)` - Async variant of `watch`
- `observeStream()` - Get `ReadableStream<WorkflowStreamEvent>`
- `streamLegacy()` - Compatibility surface with `{ stream, getWorkflowState }`

> `watch`, `watchAsync`, `observeStream`, and `streamLegacy` are SDK-only APIs.  
> REST API clients should use SSE endpoints (`POST /workflows/:id/stream` and `GET /workflows/:id/executions/:executionId/stream`) to observe workflow events.

```typescript
const stream = workflow.stream({ orderId: "ord_123" });

const unsubscribe = stream.watch((event) => {
  console.log("[watch]", event.type, event.from);
});

const unsubscribeAsync = await stream.watchAsync(async (event) => {
  if (event.type === "workflow-error") {
    await notifyTeam(event);
  }
});

const observerReader = stream.observeStream().getReader();
const observerTask = (async () => {
  while (true) {
    const { done, value } = await observerReader.read();
    if (done) break;
    console.log("[observeStream]", value.type);
  }
})();

for await (const event of stream) {
  console.log("[main iterator]", event.type);
}

unsubscribe();
unsubscribeAsync();
await observerTask;

const legacyState = await stream.streamLegacy().getWorkflowState();
console.log("Final status:", legacyState?.status);
```

## Writer API

The `writer` object is available in the execution context of all step types. Use it to emit custom events during step execution.

### Basic Usage

```typescript
.andThen({
  id: "process-data",
  execute: async ({ data, writer }) => {
    // Emit a custom event
    writer.write({
      type: "processing-started",
      metadata: {
        itemCount: data.items.length,
        timestamp: Date.now()
      }
    });

    const processed = await processItems(data.items);

    writer.write({
      type: "processing-complete",
      output: { processedCount: processed.length }
    });

    return processed;
  }
})
```

### Writer Methods

The writer provides two methods:

#### `write(event: Partial<WorkflowStreamEvent> & { type: string })`

Synchronously emits a custom event. Required fields:

- `type`: Event type identifier

Optional fields inherit from WorkflowStreamEvent. The writer automatically populates:

- `executionId`: From workflow context
- `from`: Current step name or ID
- `timestamp`: Current ISO timestamp
- `stepIndex`: Current step index
- `status`: Defaults to "running"

#### `pipeFrom(stream: AsyncIterable<any>, options?)`

Asynchronously forwards events from an agent's fullStream to the workflow stream.

```typescript
.andThen({
  id: "generate-content",
  execute: async ({ data, writer }) => {
    const agent = new Agent({ /* ... */ });
    const response = await agent.streamText(prompt);

    if (response.fullStream) {
      await writer.pipeFrom(response.fullStream, {
        prefix: "agent-",      // Prefix for event types
        agentId: agent.id,     // Override 'from' field
        filter: (part) => {    // Filter events
          return part.type !== "finish";
        }
      });
    }

    const text = await response.text;
    return { ...data, generated: text };
  }
})
```

Options for `pipeFrom`:

- `prefix?: string` - Prepended to event types (e.g., "agent-" + "text-delta" = "agent-text-delta")
- `agentId?: string` - Sets the `from` field in events
- `filter?: (part: any) => boolean` - Predicate to filter events

### Event Mapping

When using `pipeFrom`, agent stream parts are mapped to WorkflowStreamEvent:

| Stream Part Field | WorkflowStreamEvent Field | Condition                     |
| ----------------- | ------------------------- | ----------------------------- |
| `part.type`       | `type`                    | Always (with optional prefix) |
| `part.args`       | `input`                   | When type is "tool-call"      |
| `part.textDelta`  | `output`                  | When type is "text-delta"     |
| `part.result`     | `output`                  | When type is "tool-result"    |
| `part.usage`      | `metadata.usage`          | When type is "finish"         |
| `part.error`      | `metadata.error`          | When type is "error"          |

## Suspend/Resume with Streaming

### Programmatic API

When using the programmatic API, **the stream remains continuous across suspend and resume operations**. When a workflow suspends and then resumes, all events continue flowing through the same stream iterator.

#### Continuous Stream Example

```typescript
const stream = workflow.stream(input);

// Single iterator handles all events, including after resume
for await (const event of stream) {
  console.log(`Event: ${event.type} from ${event.from}`);

  if (event.type === "workflow-suspended") {
    console.log("Workflow suspended, resuming in 3 seconds...");

    // Resume after delay
    setTimeout(async () => {
      await stream.resume({ approved: true });
    }, 3000);

    // The stream continues - no need for a new iterator!
    // Events from the resumed execution will flow through this same loop
  }
}

// After the loop completes, get the final result
const finalResult = await stream.result;
console.log("Workflow completed:", finalResult);
```

#### Key Benefits

1. **Single Stream Iterator**: You don't need to create a new stream or iterator after resume
2. **Continuous Event Flow**: All events (before suspend, during suspend, and after resume) flow through the same stream
3. **Simplified Code**: No need to manage multiple streams or reconnect after suspension
4. **Complete History**: The stream captures the entire execution lifecycle

### REST API Streaming

VoltAgent streams workflow execution over Server-Sent Events (SSE). The Hono server keeps an active stream open during suspension. Send the resume request separately.

`watch` is not exposed as a separate REST endpoint; SSE streaming is the REST equivalent for event observation.

#### Starting a Stream

```typescript
// Start workflow stream via REST API
const response = await fetch("http://localhost:3141/workflows/expense-approval/stream", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    input: {
      employeeId: "EMP001",
      amount: 750,
      category: "travel",
      description: "Conference attendance",
    },
    options: {
      userId: "user-123",
      executionId: "exec-456",
    },
  }),
});

// Process SSE stream
const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;

  const text = decoder.decode(value);
  // Parse SSE events (lines starting with "data: ")
  const lines = text.split("\n");
  for (const line of lines) {
    if (line.startsWith("data: ")) {
      const event = JSON.parse(line.slice(6));
      console.log(`[${event.type}] ${event.from}`, event);

      if (event.type === "workflow-suspended") {
        console.log("Waiting for approval", event.executionId);
      }
    }
  }
}
```

#### Resuming an execution

Use the execution ID from the stream. The server resumes the active session when available. Once the session has closed, it uses the registered workflow's stored checkpoint.

```typescript
// After suspension, resume via separate endpoint
const resumeResponse = await fetch(
  "http://localhost:3141/workflows/expense-approval/executions/exec-456/resume",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      resumeData: {
        approved: true,
        managerId: "MGR001",
        comments: "Approved for conference",
      },
    }),
  }
);

// The HTTP response includes the resumed execution's status and result.
const result = await resumeResponse.json();
if (!result.success) throw new Error(result.error);
console.log(result.data.status, result.data.result);
```

#### Comparison: Programmatic vs REST API

| Feature             | Programmatic API       | REST API                  |
| ------------------- | ---------------------- | ------------------------- |
| Initial execution   | Streamed               | Streamed via SSE          |
| Suspension handling | Stream stays open      | Active SSE stays open     |
| Resume behavior     | Call `stream.resume()` | POST to `/resume`         |
| Use case            | Long-running processes | Request-response patterns |

#### Complete REST API Example

If the store commits a suspension but its acknowledgement is lost, the stream reports
`workflow-error` without a live `workflow-suspended` event. Keep the execution ID.
If the stream fails or the connection drops, check the same execution
on a server using the same workflow and store. Request approval only for a confirmed
`suspended` checkpoint. This example retries only the state lookup, up to twice
for network failures, timeouts, rate limits, or server errors. After reconnecting,
use `error.executionId` to check the saved state again. Starting the example again
creates a new run. If the resume response was lost, check whether it took effect
before sending another decision.
For a `running` checkpoint, follow [restart recovery](./suspend-resume.md#restart-a-single-execution)
only after confirming the original worker has stopped.

```typescript
import { safeStringify } from "@voltagent/internal";

async function readState(url: string) {
  for (let attempt = 1; ; attempt++) {
    let status = 0;
    try {
      const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
      if (response.ok) return (await response.json()).data;
      status = response.status;
      await response.body?.cancel();
      throw new Error(`Cannot verify execution (HTTP ${status})`);
    } catch (cause) {
      const network = cause instanceof TypeError || (cause instanceof Error && cause.name === "TimeoutError");
      const transient = status ? status === 408 || status === 429 || status >= 500 : network;
      if (!transient || attempt === 3) throw cause;
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }
}

async function executeWorkflowWithREST() {
  const workflowId = "expense-approval";
  const executionId = crypto.randomUUID();
  const workflowUrl = `http://localhost:3141/workflows/${workflowId}`;
  const executionUrl = `${workflowUrl}/executions/${executionId}`;

  async function post(url: string, body: unknown) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: safeStringify(body),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`HTTP ${response.status}`);
    }
    return response;
  }

  try {
    const stream = await post(`${workflowUrl}/stream`, {
      input: {
        employeeId: "EMP001",
        amount: 750,
        category: "travel",
        description: "Conference attendance",
      },
      options: { userId: "user-123", executionId },
    });
    if (!stream.body) throw new Error("Missing event stream");

    let pending = "";
    let suspended = false;
    let readError: unknown;
    const chunks = stream.body.pipeThrough(new TextDecoderStream());
    const reader = chunks.getReader();
    try {
      while (!suspended) {
        const chunk = await reader.read().catch((cause) => {
          readError = cause;
          return null;
        });
        if (!chunk || chunk.done) break;
        const lines = (pending + chunk.value).split("\n");
        pending = lines.pop()!;
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const event = JSON.parse(line.slice(6));
          if (event.executionId !== executionId) continue;
          console.log(executionId, event.type);
          if (event.type === "workflow-suspended") suspended = true;
          if (event.type === "workflow-result" && event.status !== "error") return event;
        }
      }
    } finally {
      reader.releaseLock();
      if (!readError) await chunks.cancel();
    }

    // A failed or interrupted stream can leave a committed checkpoint.
    if (!suspended) {
      const state = await readState(`${executionUrl}/state`).catch((cause) => {
        if (!readError) throw cause;
        throw new AggregateError([readError, cause], "Stream and state lookup failed");
      });
      if (
        state?.workflowId !== workflowId ||
        state.id !== executionId ||
        state.status !== "suspended" ||
        !state.suspension
      ) {
        throw readError ?? new Error("Execution has no confirmed suspension");
      }
    }

    // Simulate waiting for the manager's decision.
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const response = await post(`${executionUrl}/resume`, {
      resumeData: { approved: true, managerId: "MGR001", adjustedAmount: 700 },
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    if (result.data?.executionId !== executionId || !result.data.status) {
      throw new Error("Invalid resume response", { cause: result });
    }
    if (result.data.status === "error") {
      throw new Error("Resumed workflow failed", { cause: result.data });
    }
    return result;
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Workflow request failed";
    throw Object.assign(new Error(`${message} (${executionId})`, { cause }), { executionId });
  }
}
```

The example stops reading SSE to handle approval inline. To keep observing the active
session, send the resume request from a separate handler while the reader stays open.

### Suspend/Resume Event Flow

> **Important:** Register your workflow with `new VoltAgent({ workflows: { ... } })` so suspend/resume streaming works with the registry and REST endpoints.

```typescript
// Example workflow with suspension
const workflow = createWorkflowChain(config)
  .andThen({
    id: "check-approval",
    execute: async ({ data, suspend, resumeData }) => {
      if (!resumeData) {
        // First execution - suspend for approval
        await suspend("Approval required", { requestId: data.id });
      }
      // After resume - continue with resumeData
      return { ...data, approved: resumeData.approved };
    },
  })
  .andThen({
    id: "process",
    execute: async ({ data }) => {
      // This step executes after resume
      return processApprovedData(data);
    },
  });

// Stream captures entire lifecycle
const stream = workflow.stream({ id: "123", amount: 1000 });

for await (const event of stream) {
  console.log(event.type);
  // Output sequence:
  // 1. "workflow-start"
  // 2. "step-start" (check-approval)
  // 3. "workflow-suspended"
  // --- resume called ---
  // 4. "step-complete" (check-approval)
  // 5. "step-start" (process)
  // 6. "step-complete" (process)
  // 7. "workflow-complete"

  if (event.type === "workflow-suspended") {
    await stream.resume({ approved: true });
  }
}
```

## Usage Tracking

Workflows automatically track token usage from `andAgent` steps. The accumulated usage is available on the execution result:

```typescript
const execution = await workflow.run(input);

console.log(execution.usage);
// {
//   promptTokens: 250,
//   completionTokens: 150,
//   totalTokens: 400
// }
```

### Accumulation Rules

- Only `andAgent` steps contribute to usage
- Custom agent calls in `andThen` steps are not tracked
- Usage accumulates across all andAgent executions
- Default values are 0 if no agents are used

### Accessing Usage in Steps

The accumulated usage is available in the state:

```typescript
.andThen({
  id: "check-usage",
  execute: async ({ data, state }) => {
    if (state.usage.totalTokens > 1000) {
      console.log("High token usage:", state.usage.totalTokens);
    }
    return data;
  }
})
```

## Implementation Patterns

### Progress Monitoring

Track progress through multi-step operations:

```typescript
.andThen({
  id: "batch-processor",
  execute: async ({ data, writer }) => {
    const items = data.items;
    const results = [];

    for (let i = 0; i < items.length; i++) {
      writer.write({
        type: "batch-progress",
        metadata: {
          current: i + 1,
          total: items.length,
          percentage: ((i + 1) / items.length) * 100
        }
      });

      results.push(await processItem(items[i]));
    }

    return { ...data, results };
  }
})
```

### Debugging Data Flow

Emit checkpoint events to trace data transformations:

```typescript
.andThen({
  id: "transform",
  execute: async ({ data, writer }) => {
    writer.write({
      type: "debug-checkpoint",
      metadata: {
        stepName: "transform",
        inputKeys: Object.keys(data),
        inputSize: JSON.stringify(data).length
      }
    });

    const transformed = transformData(data);

    writer.write({
      type: "debug-checkpoint",
      metadata: {
        stepName: "transform",
        outputKeys: Object.keys(transformed),
        outputSize: JSON.stringify(transformed).length
      }
    });

    return transformed;
  }
})
```

### Cost Tracking

Monitor token usage and calculate costs:

```typescript
const workflow = createWorkflowChain(config)
  .andAgent(prompt1, agent1, { schema: schema1 })
  .andAgent(prompt2, agent2, { schema: schema2 })
  .andThen({
    id: "calculate-cost",
    execute: async ({ data, state }) => {
      const costPerToken = 0.0001; // Example rate
      const totalCost = state.usage.totalTokens * costPerToken;

      return {
        ...data,
        tokenUsage: state.usage,
        estimatedCost: totalCost,
      };
    },
  });

const execution = await workflow.run(input);

// Final usage and cost
console.log("Total tokens:", execution.usage.totalTokens);
console.log("Estimated cost:", execution.result.estimatedCost);
```

### Real-time UI Updates

This example uses a Node.js WebSocket for one approval step. The client echoes the
execution ID with its decision. Register the workflow with the same Memory used for
the run. If the stream ends in error, [check the saved suspension](#complete-rest-api-example)
and resume through the registry. Calling `resume()` on a failed stream throws.
If the socket closes during approval, use `error.executionId` to look up the pending
decision after reconnecting.

```typescript
import { on } from "node:events";
import { WorkflowRegistry } from "@voltagent/core";
import { safeStringify } from "@voltagent/internal";

async function executeWithLiveUpdates(workflow, input, ws) {
  let stream = workflow.stream(input);
  const { executionId } = stream;

  async function requestApproval(suspendData) {
    const messages = on(ws, "message", { close: ["close"] });
    try {
      if (ws.readyState !== ws.OPEN) throw new Error("Socket unavailable");
      ws.send(safeStringify({ type: "approval-required", executionId, suspendData }));
      for await (const [message] of messages) {
        const data = JSON.parse(message.toString());
        if (data.type === "approve" && data.executionId === executionId) return data.resumeData;
      }
      throw new Error("Socket closed");
    } catch (cause) {
      throw Object.assign(new Error(`Approval interrupted for ${executionId}`, { cause }), {
        executionId,
      });
    } finally {
      await messages.return?.();
    }
  }

  // Send events to WebSocket client
  for await (const event of stream) {
    ws.send(
      safeStringify({
        type: "workflow-event",
        event: event,
      })
    );

    // Handle specific events
    if (event.type === "step-complete") {
      ws.send(
        safeStringify({
          type: "step-progress",
          completed: event.stepIndex + 1,
          total: workflow.steps.length,
        })
      );
    }

    // Handle suspension for user approval
    if (event.type === "workflow-suspended") {
      const approval = await requestApproval(event.metadata?.suspendData);
      stream = await stream.resume(approval);
    }
  }

  if ((await stream.status) === "error") {
    const state = await workflow.memory.getWorkflowState(executionId).catch((cause: unknown) => {
      throw Object.assign(new Error(`Cannot read execution ${executionId}`, { cause }), { executionId });
    });
    if (
      state?.workflowId !== workflow.id ||
      state.id !== executionId ||
      state.status !== "suspended" ||
      !state.suspension
    ) {
      throw await stream.error;
    }
    const approval = await requestApproval(state.suspension.suspendData);
    const registry = WorkflowRegistry.getInstance();
    const resumed = await registry.resumeSuspendedWorkflow(workflow.id, executionId, approval);
    if (resumed?.status === "error") throw resumed.error;
    return resumed?.result;
  }

  return await stream.result;
}
```

## Streaming to the AI SDK `useChat` hook

Workflows can stream as **AI SDK–compatible `UIMessage` chunks**, which can be consumed directly by [`useChat`](https://sdk.vercel.ai/docs/api-reference/use-chat).

All workflow events are converted into `data-*` messages, for example:

- `workflow-start` → `data-workflow-start`
- `workflow-complete` → `data-workflow-complete`

### Backend

```ts
import { workflow } from "./workflow";

export async function POST(req: Request) {
  const streamResult = workflow.stream({
    text: req.text,
    conversationId,
    userId,
  });

  return streamResult.toUIMessageStreamResponse();
}
```

## Technical Constraints

### Stream Ordering

Events are emitted in execution order through a central `WorkflowStreamController`. This ensures:

- Events maintain chronological order
- Parent events precede child events
- Custom events appear between step-start and step-complete

### Memory Considerations

The stream buffers all events until consumed. For long-running workflows:

- Consume events as they're generated
- Avoid storing large objects in event metadata
- Use event filtering when piping agent streams

### Error Handling

Stream consumption continues even if individual events fail to process:

```typescript
for await (const event of execution.stream) {
  try {
    await processEvent(event);
  } catch (error) {
    console.error(`Failed to process event ${event.type}:`, error);
    // Stream continues
  }
}
```

### Async Iterator Behavior

The stream is an async iterator that:

- Yields events as they're emitted
- Completes when the workflow finishes (success or error)
- **Remains open during suspension** - continues after resume
- Cannot be restarted once consumed
- Maintains event order across suspend/resume cycles

## API Reference

### WorkflowExecutionResult

Returned by `.run()` method - standard execution without streaming:

```typescript
interface WorkflowExecutionResult<RESULT_SCHEMA, RESUME_SCHEMA> {
  executionId: string;
  workflowId: string;
  startAt: Date;
  endAt: Date;
  status: "completed" | "suspended" | "cancelled" | "error";
  result: z.infer<RESULT_SCHEMA> | null;
  usage: UsageInfo;
  suspension?: WorkflowSuspensionMetadata;
  cancellation?: WorkflowCancellationMetadata;
  error?: unknown;
  resume: (
    input: z.infer<RESUME_SCHEMA>,
    options?: { stepId?: string }
  ) => Promise<WorkflowExecutionResult<RESULT_SCHEMA, RESUME_SCHEMA>>;
}
```

### WorkflowStreamResult

Returned by `.stream()` method - real-time streaming execution:

```typescript
interface WorkflowStreamResult<RESULT_SCHEMA, RESUME_SCHEMA>
  extends AsyncIterable<WorkflowStreamEvent> {
  executionId: string;
  workflowId: string;
  startAt: Date;
  // Promise-based fields that resolve when execution completes
  endAt: Promise<Date>;
  status: Promise<"completed" | "suspended" | "cancelled" | "error">;
  result: Promise<z.infer<RESULT_SCHEMA> | null>;
  suspension: Promise<WorkflowSuspensionMetadata | undefined>;
  cancellation: Promise<WorkflowCancellationMetadata | undefined>;
  error: Promise<unknown | undefined>;
  usage: Promise<UsageInfo>;
  // Resume continues with the same stream
  resume: (
    input: z.infer<RESUME_SCHEMA>,
    options?: { stepId?: string }
  ) => Promise<WorkflowStreamResult<RESULT_SCHEMA, RESUME_SCHEMA>>;
  suspend: (reason?: string) => void;
  cancel: (reason?: string) => void;
  abort: () => void;
  watch: (cb: (event: WorkflowStreamEvent) => void | Promise<void>) => () => void;
  watchAsync: (cb: (event: WorkflowStreamEvent) => void | Promise<void>) => Promise<() => void>;
  observeStream: () => ReadableStream<WorkflowStreamEvent>;
  streamLegacy: () => {
    stream: ReadableStream<WorkflowStreamEvent>;
    getWorkflowState: () => Promise<any>;
  };
}
```

### WorkflowStartAsyncResult

Returned by `.startAsync()` method - starts in the background and returns immediately:

```typescript
interface WorkflowStartAsyncResult {
  executionId: string;
  workflowId: string;
  startAt: Date;
}
```

### WorkflowTimeTravelOptions

Used by `.timeTravel()` and `.timeTravelStream()` to replay a historical execution:

```typescript
interface WorkflowTimeTravelOptions {
  executionId: string; // Source execution ID
  stepId: string; // Step to replay from
  inputData?: unknown; // Optional selected-step input override
  resumeData?: unknown; // Optional resume payload override
  workflowStateOverride?: Record<string, unknown>; // Optional shared workflow state override
}
```

`.timeTravelStream()` returns `WorkflowStreamResult`, just like `.stream()`, but uses historical state as its starting point.

### Key Differences

| Feature          | `.run()`                  | `.startAsync()`            | `.stream()`            |
| ---------------- | ------------------------- | -------------------------- | ---------------------- |
| Returns          | `WorkflowExecutionResult` | `WorkflowStartAsyncResult` | `WorkflowStreamResult` |
| Waits for finish | Yes                       | No                         | No                     |
| Event streaming  | No                        | No                         | Yes (AsyncIterable)    |
| Field resolution | Immediate                 | Immediate metadata         | Promise-based          |
| Use case         | Simple execution          | Background trigger         | Real-time monitoring   |
| Resume behavior  | New execution             | Via stored execution state | Same stream continues  |

### UsageInfo

```typescript
interface UsageInfo {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}
```

### WorkflowStreamWriter

```typescript
interface WorkflowStreamWriter {
  write(event: Partial<WorkflowStreamEvent> & { type: string }): void;

  pipeFrom(
    fullStream: AsyncIterable<any>,
    options?: {
      prefix?: string;
      agentId?: string;
      filter?: (part: any) => boolean;
    }
  ): Promise<void>;
}
```
