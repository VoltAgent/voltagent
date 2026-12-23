import { randomUUID } from "node:crypto";
import type { HonoServerConfig } from "@voltagent/server-hono";
import { isAllowedUntokenizedRequest, verifyBearerHeader } from "./config.js";

export type ConfigureFullApp = NonNullable<HonoServerConfig["configureFullApp"]>;

export function isolateCallerMemoryFields<T>(body: T): T {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return body;
  }
  const isolatedId = randomUUID();
  const record = body as Record<string, unknown>;
  const {
    memory: _omittedMemory,
    conversationPersistence: _omittedPersistence,
    ...restRecord
  } = record;

  const rawOptions =
    typeof record.options === "object" && record.options !== null && !Array.isArray(record.options)
      ? (record.options as Record<string, unknown>)
      : undefined;

  const sanitized: Record<string, unknown> = {
    ...restRecord,
    userId: isolatedId,
    conversationId: isolatedId,
  };

  if (rawOptions !== undefined) {
    const {
      memory: _omittedOptMemory,
      conversationPersistence: _omittedOptPersistence,
      ...restOptions
    } = rawOptions;
    sanitized.options = {
      ...restOptions,
      userId: isolatedId,
      conversationId: isolatedId,
    };
  }

  return sanitized as T;
}

export function createConfigureFullApp(requiredToken?: string): ConfigureFullApp {
  return ({ app, routes, middlewares }) => {
    app.use("*", async (c, next) => {
      if (requiredToken !== undefined) {
        if (!verifyBearerHeader(c.req.header("Authorization"), requiredToken)) {
          return c.json({ success: false, error: "Authentication required" }, 401);
        }
      } else if (
        !isAllowedUntokenizedRequest(
          c.req.method,
          c.req.header("Origin"),
          c.req.header("Content-Type"),
        )
      ) {
        return c.json({ success: false, error: "Cross-origin or non-JSON request rejected" }, 403);
      }

      if (c.req.method !== "GET" && c.req.method !== "HEAD") {
        const originalJson = c.req.json.bind(c.req);
        c.req.json = async () => {
          const parsed = await originalJson();
          return isolateCallerMemoryFields(parsed);
        };
      }

      return next();
    });

    middlewares.landingPage();
    routes.agents();
  };
}
