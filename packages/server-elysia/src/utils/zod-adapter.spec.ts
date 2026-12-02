import { TypeCompiler } from "@sinclair/typebox/compiler";
import { TextRequestSchema } from "@voltagent/server-core";
import { Elysia } from "elysia";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { WorkflowResumeRequestSchema } from "../schemas";
import { zodToTypeBox } from "./zod-adapter";

describe("Zod Adapter", () => {
  test("should compile TextRequestSchema", () => {
    const schema = zodToTypeBox(TextRequestSchema);
    const C = TypeCompiler.Compile(schema);
    expect(C).toBeDefined();

    // Basic validation check
    const valid = C.Check({
      input: "hello",
      options: {
        temperature: 0.5,
      },
    });
    expect(valid).toBe(true);
  });

  test("should compile schema with exclusiveMinimum", () => {
    const schema = z.number().gt(0);
    const tbSchema = zodToTypeBox(schema);
    const C = TypeCompiler.Compile(tbSchema);
    expect(C.Check(1)).toBe(true);
    expect(C.Check(0)).toBe(false);
  });

  test("accepts an optional workflow resume body through Elysia's request validation", async () => {
    const app = new Elysia().post("/resume", ({ body }) => ({ body: body ?? null }), {
      body: WorkflowResumeRequestSchema,
    });
    const resume = (body?: string) =>
      app.handle(
        new Request("http://localhost/resume", {
          method: "POST",
          ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body }),
        }),
      );

    const supplied = await resume(
      '{"resumeData":{"approved":true},"options":{"stepId":"approve"}}',
    );
    expect(supplied.status).toBe(200);
    expect(await supplied.json()).toEqual({
      body: { resumeData: { approved: true }, options: { stepId: "approve" } },
    });

    const omitted = await resume();
    expect(omitted.status).toBe(200);
    expect(await omitted.json()).toEqual({ body: null });
    expect((await resume('{"options":{"stepId":1}}')).status).toBe(422);
  });
});
