import type { ServerProviderDeps } from "@voltagent/core";
import type { Logger } from "@voltagent/internal";
import { handleAttachWorkflowStream, handleStreamWorkflow } from "@voltagent/server-core";
import { Elysia } from "elysia";
import { describe, expect, it, vi } from "vitest";
import { registerA2ARoutes } from "./a2a.routes";
import { registerObservabilityRoutes } from "./observability";
import { registerTriggerRoutes } from "./trigger.routes";
import { registerWorkflowRoutes } from "./workflow.routes";

vi.mock("@voltagent/server-core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@voltagent/server-core")>()),
  handleAttachWorkflowStream: vi.fn(),
  handleStreamWorkflow: vi.fn(),
}));

describe("Route Registration", () => {
  it.each([
    ["POST", "/workflows/wf/stream", handleStreamWorkflow],
    ["GET", "/workflows/wf/executions/run/stream?fromSequence=0", handleAttachWorkflowStream],
  ] as const)("preserves the workflow SSE frame on %s %s", async (method, path, handler) => {
    const frame = 'id: 1\ndata: {"type":"workflow-result","status":"completed"}\n\n';
    vi.mocked(handler).mockResolvedValueOnce(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(frame));
          controller.close();
        },
      }),
    );
    const app = new Elysia();
    registerWorkflowRoutes(app, {} as ServerProviderDeps, console as unknown as Logger);
    const response = await app.handle(
      new Request(`http://localhost${path}`, {
        method,
        ...(method === "POST"
          ? {
              headers: { "Content-Type": "application/json" },
              body: '{"input":{}}',
            }
          : {}),
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/event-stream");
    expect(await response.text()).toBe(frame);
  });

  it("should register trigger routes", () => {
    const app = new Elysia();
    const deps = {
      triggerRegistry: {
        list: vi.fn().mockReturnValue([{ path: "/trigger/test", method: "POST" }]),
      },
    };

    registerTriggerRoutes(app, deps as any, console as any);

    const paths = app.routes.map((r) => r.path);
    expect(paths).toContain("/trigger/test");
  });

  it("should register observability routes", () => {
    const app = new Elysia();
    const deps = {};

    registerObservabilityRoutes(app, deps as any, console as any);

    const paths = app.routes.map((r) => r.path);
    // Check for some known observability routes
    // Note: paths might be prefixed or exact depending on implementation
    // Based on observability.ts, they seem to be absolute paths
    expect(paths).toContain("/setup-observability");
    expect(paths).toContain("/observability/traces");
  });

  it("should register A2A routes", () => {
    const app = new Elysia();
    const deps = {
      a2a: {
        registry: {
          list: () => [{ id: "test-server" }],
        },
      },
    };

    registerA2ARoutes(app, deps as any, console as any);

    const paths = app.routes.map((r) => r.path);
    // Based on A2A_ROUTES log, it registers /a2a/:serverId
    expect(paths).toContain("/a2a/:serverId");
  });
});
