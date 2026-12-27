import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { fundingTool, input } from "../src/funding.js";

const usdc = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const route = {
  path: "/bridge/ethereum/usdc/base/usdc/",
  from: { chainId: "evm:1", address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" },
  to: { chainId: "evm:8453", address: usdc },
};

function exercise(source: "base-eth" | "ethereum-usdc", data: unknown, isError = false) {
  const tool = fundingTool(async (request) => {
    const swap = source === "base-eth";
    assert.equal(request.name, swap ? "bitpont_swapMarketWorkflow" : "bitpont_bridgeRouteSearch");
    assert.deepEqual(
      Object.keys(request.arguments).sort(),
      swap
        ? ["from", "network", "to"]
        : ["destinationNetwork", "from", "limit", "sourceNetwork", "to"],
    );
    return { content: { isError, structuredContent: { state: "available", data } } };
  });
  assert.ok(tool.execute);
  return tool.execute({ source });
}

test("a matching swap or bridge returns only the expected hosted URL", async () => {
  const match = z
    .object({
      available: z.literal(true),
      reviewUrl: z.string().url(),
      notice: z.string().regex(/fees/),
    })
    .strict();
  const swap = await exercise("base-eth", {
    network: "base",
    workspace: "/swap/base/eth/usdc/",
    from: { address: "0x0000000000000000000000000000000000000000" },
    to: { address: usdc },
  });
  assert.equal(match.parse(swap).reviewUrl, "https://www.bitpont.com/swap/base/eth/usdc/");
  const bridge = await exercise("ethereum-usdc", { items: [route] });
  assert.equal(
    match.parse(bridge).reviewUrl,
    "https://www.bitpont.com/bridge/ethereum/usdc/base/usdc/",
  );
});

test("a missing or inconsistent catalogue result never yields a link", async () => {
  for (const items of [
    [],
    [route, route],
    [{ ...route, path: "//example.invalid/" }],
    [{ ...route, to: { ...route.to, chainId: "evm:84532" } }],
    [{ ...route, to: { ...route.to, address: route.from.address } }],
  ]) {
    assert.deepEqual(await exercise("ethereum-usdc", { items }), { available: false });
  }
  assert.deepEqual(await exercise("ethereum-usdc", { items: [route] }, true), { available: false });
  assert.deepEqual(await exercise("base-eth", null), { available: false });
});

test("rejects other sources and extra inputs", () => {
  assert.equal(input.safeParse({ source: "other" }).success, false);
  assert.equal(input.safeParse({ source: "base-eth", wallet: "private" }).success, false);
});
