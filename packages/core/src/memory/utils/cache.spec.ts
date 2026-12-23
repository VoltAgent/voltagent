import { afterEach, describe, expect, it, vi } from "vitest";
import { BatchEmbeddingCache, EmbeddingCache } from "./cache";

afterEach(() => {
  vi.useRealTimers();
});

describe("EmbeddingCache", () => {
  it("does not return a colliding entry for distinct texts with identical 32-bit hashes", () => {
    const cache = new EmbeddingCache();
    // "Aa" and "BB" collide under the classic 31x 32-bit hash and share length 2.
    cache.set("Aa", [1]);

    expect(cache.get("BB")).toBeNull();
    expect(cache.has("BB")).toBe(false);
    expect(cache.get("Aa")).toEqual([1]);

    cache.set("BB", [2]);
    expect(cache.get("Aa")).toEqual([1]);
    expect(cache.get("BB")).toEqual([2]);
    expect(cache.getStats().size).toBe(2);
  });

  it("distinguishes long texts that share the same 100-char prefix", () => {
    const cache = new EmbeddingCache();
    const prefix = "x".repeat(120);
    const first = `${prefix}Aa`;
    const second = `${prefix}BB`;

    cache.set(first, [1, 0]);
    cache.set(second, [0, 1]);

    expect(cache.get(first)).toEqual([1, 0]);
    expect(cache.get(second)).toEqual([0, 1]);
  });

  it("evicts least recently used entries including empty-string keys", () => {
    const cache = new EmbeddingCache(2);
    cache.set("", [0]);
    cache.set("first", [1]);
    // Adding a third entry must evict "" (empty string key).
    cache.set("second", [2]);

    expect(cache.get("")).toBeNull();
    expect(cache.get("first")).toEqual([1]);
    expect(cache.get("second")).toEqual([2]);
    expect(cache.getStats().size).toBe(2);
  });

  it("refreshes recency on set for an existing key", () => {
    const cache = new EmbeddingCache(2);
    cache.set("a", [1]);
    cache.set("b", [2]);
    // Updating "a" makes "b" the oldest entry.
    cache.set("a", [10]);
    cache.set("c", [3]);

    expect(cache.get("b")).toBeNull();
    expect(cache.get("a")).toEqual([10]);
    expect(cache.get("c")).toEqual([3]);
  });

  it("expires entries after TTL and removes them on cleanup", () => {
    vi.useFakeTimers();
    const cache = new EmbeddingCache(10, 1000);
    cache.set("a", [1]);

    vi.advanceTimersByTime(1001);
    expect(cache.getStats().validEntries).toBe(0);
    expect(cache.get("a")).toBeNull();

    cache.set("b", [2]);
    vi.advanceTimersByTime(1001);
    cache.cleanup();
    expect(cache.getStats().size).toBe(0);
  });

  it("does not store entries when maxSize is zero or negative", () => {
    for (const maxSize of [0, -1]) {
      const cache = new EmbeddingCache(maxSize);
      cache.set("hello", [1, 2, 3]);
      expect(cache.get("hello")).toBeNull();
      expect(cache.has("hello")).toBe(false);
      expect(cache.getStats().size).toBe(0);
    }
  });

  it("distinguishes strings with different unpaired UTF-16 surrogates", () => {
    const cache = new EmbeddingCache();
    cache.set("\ud800", [1]);

    expect(cache.get("\ud801")).toBeNull();
    expect(cache.get("\ud800")).toEqual([1]);
  });
});

describe("BatchEmbeddingCache", () => {
  it("handles colliding keys accurately in getBatch and splitByCached", () => {
    const cache = new BatchEmbeddingCache();
    cache.setBatch(["Aa"], [[1]]);

    expect(cache.getBatch(["Aa", "BB"])).toEqual([[1], null]);
    expect(cache.splitByCached(["Aa", "BB"])).toEqual({
      cached: [{ text: "Aa", embedding: [1], index: 0 }],
      uncached: [{ text: "BB", index: 1 }],
    });
  });
});
