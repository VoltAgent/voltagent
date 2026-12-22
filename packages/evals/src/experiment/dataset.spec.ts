import { describe, expect, it } from "vitest";

import { resolveExperimentDataset } from "./dataset.js";

describe("resolveExperimentDataset", () => {
  it("closes an async source at the limit without reading the next page", async () => {
    let closed = false;
    async function* items() {
      try {
        yield { id: "first", input: "hello" };
        throw new Error("Next page unavailable");
      } finally {
        closed = true;
      }
    }

    const dataset = await resolveExperimentDataset({ items: items(), limit: 1 });
    const ids: string[] = [];
    for await (const item of dataset.items) {
      ids.push(item.id);
    }

    expect(ids).toEqual(["first"]);
    expect(closed).toBe(true);
  });

  it("leaves a synchronous source untouched when the limit is zero", async () => {
    function* items() {
      yield { id: "first", input: "hello" };
    }
    const source = items();
    const dataset = await resolveExperimentDataset({ items: source }, { limit: 0 });
    const ids: string[] = [];
    for await (const item of dataset.items) {
      ids.push(item.id);
    }

    expect(ids).toEqual([]);
    expect(source.next().value).toEqual({ id: "first", input: "hello" });
  });
});
