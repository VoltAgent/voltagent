import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { agentLookup, fundingTool, input, parseLookup } from "../src/funding.js";

const usdc = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const eth = "0x0000000000000000000000000000000000000000";
const pair = {
  network: "base",
  path: "/swap/base/eth/usdc/",
  from: { chainId: "evm:8453", address: eth },
  to: { chainId: "evm:8453", address: usdc },
};
const route = {
  path: "/bridge/ethereum/usdc/base/usdc/",
  from: { chainId: "evm:1", address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" },
  to: { chainId: "evm:8453", address: usdc },
};

function single(item: typeof pair | typeof route) {
  return { total: 1, items: [item], nextOffset: null };
}

function exercise(source: "base-eth" | "ethereum-usdc", data: unknown) {
  const tool = fundingTool(async (request) => {
    const swap = source === "base-eth";
    assert.equal(request.name, swap ? "bitpont_spotPairSearch" : "bitpont_bridgeRouteSearch");
    assert.deepEqual(
      request.arguments,
      swap
        ? { network: "base", from: eth, to: usdc, limit: 2 }
        : {
            sourceNetwork: "ethereum",
            destinationNetwork: "base",
            from: route.from.address,
            to: usdc,
            limit: 2,
          },
    );
    return { content: { isError: false, structuredContent: { state: "available", data } } };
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
  const swap = await exercise("base-eth", single(pair));
  assert.equal(match.parse(swap).reviewUrl, "https://www.bitpont.com/swap/base/eth/usdc/");
  const bridge = await exercise("ethereum-usdc", single(route));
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
    assert.deepEqual(await exercise("ethereum-usdc", { ...single(route), items }), {
      available: false,
    });
  }
  assert.deepEqual(await exercise("base-eth", null), { available: false });
});

test("a partial page or a mismatched swap identity never yields a link", async () => {
  for (const data of [
    { ...single(pair), total: 2 },
    { ...single(pair), nextOffset: 1 },
    single({ ...pair, network: "ethereum" }),
    single({ ...pair, path: "/swap/base/usdc/eth/" }),
    single({ ...pair, from: { ...pair.from, chainId: "evm:1" } }),
    single({ ...pair, to: { ...pair.to, address: route.from.address } }),
  ]) {
    assert.deepEqual(await exercise("base-eth", data), { available: false });
  }
  assert.deepEqual(await exercise("ethereum-usdc", { ...single(route), total: 2 }), {
    available: false,
  });
});

test("rejects other sources and extra inputs", () => {
  assert.equal(input.safeParse({ source: "other" }).success, false);
  assert.equal(input.safeParse({ source: "base-eth", wallet: "private" }).success, false);
});

test("the agent flag works on either side of the source and with the default", () => {
  assert.deepEqual(parseLookup([]), { source: "base-eth", agent: false });
  assert.deepEqual(parseLookup(["--agent"]), { source: "base-eth", agent: true });
  for (const source of ["base-eth", "ethereum-usdc"]) {
    assert.deepEqual(parseLookup(["--agent", source]), { source, agent: true });
    assert.deepEqual(parseLookup([source, "--agent"]), { source, agent: true });
  }
  assert.throws(() => parseLookup(["--unknown"]));
  assert.throws(() => parseLookup(["base-eth", "ethereum-usdc"]));
});

test("only an exact tool match can produce agent output, regardless of model text", async () => {
  const invented = { text: "Confirmed! https://invalid.example/" };
  let calls = 0;
  const call = async () => {
    calls++;
    return { content: { structuredContent: { state: "available", data: single(route) } } };
  };
  const skipped = await agentLookup("ethereum-usdc", call, async () => invented);
  assert.deepEqual(skipped, { available: false });
  const wrong = await agentLookup("ethereum-usdc", call, async (tool) => {
    assert.ok(tool.execute);
    await tool.execute({ source: "base-eth" });
    return invented;
  });
  assert.deepEqual(wrong, { available: false });
  assert.equal(calls, 0);
  const matched = await agentLookup("ethereum-usdc", call, async (tool) => {
    assert.ok(tool.execute);
    await tool.execute({ source: "ethereum-usdc" });
    return invented;
  });
  assert.equal(calls, 1);
  assert.deepEqual(matched, await exercise("ethereum-usdc", single(route)));
});

test("an MCP error reply fails both modes even with matching route data", async () => {
  const errorReply = async () => ({
    content: {
      isError: true,
      structuredContent: { state: "available", data: single(route) },
    },
  });
  const direct = fundingTool(errorReply);
  assert.ok(direct.execute);
  await assert.rejects(
    Promise.resolve(direct.execute({ source: "ethereum-usdc" })),
    /Bitpont catalogue lookup failed/,
  );
  await assert.rejects(
    agentLookup("ethereum-usdc", errorReply, async (tool) => {
      assert.ok(tool.execute);
      await Promise.allSettled([tool.execute({ source: "ethereum-usdc" })]);
    }),
    /Bitpont catalogue lookup failed/,
  );
});

test("an empty catalogue reply is a successful lookup without a match", async () => {
  const data = { total: 0, items: [], nextOffset: null };
  const empty = async () => ({ content: { structuredContent: { state: "available", data } } });
  assert.deepEqual(await exercise("base-eth", data), { available: false });
  const result = await agentLookup("base-eth", empty, async (tool) => {
    assert.ok(tool.execute);
    return tool.execute({ source: "base-eth" });
  });
  assert.deepEqual(result, { available: false });
});

test("a transport failure that the agent catches still fails the lookup", async () => {
  const offline = async () => {
    throw new Error("Connection failed");
  };
  const direct = fundingTool(offline);
  assert.ok(direct.execute);
  await assert.rejects(
    Promise.resolve(direct.execute({ source: "ethereum-usdc" })),
    /Connection failed/,
  );
  await assert.rejects(
    agentLookup("ethereum-usdc", offline, async (tool) => {
      assert.ok(tool.execute);
      await assert.rejects(
        Promise.resolve(tool.execute({ source: "ethereum-usdc" })),
        /Connection failed/,
      );
    }),
    /Bitpont catalogue lookup failed/,
  );
});

test("parallel tool calls share one request and a fresh run can retry after failure", async () => {
  let attempts = 0;
  const retry = async () => {
    if (++attempts === 1) throw new Error("Timeout");
    return { content: { structuredContent: { state: "available", data: single(route) } } };
  };
  const run = () =>
    agentLookup("ethereum-usdc", retry, async (tool) => {
      assert.ok(tool.execute);
      await Promise.allSettled([
        tool.execute({ source: "ethereum-usdc" }),
        tool.execute({ source: "ethereum-usdc" }),
      ]);
    });
  await assert.rejects(run(), /Bitpont catalogue lookup failed/);
  assert.equal(attempts, 1);
  const result = await run();
  assert.equal(attempts, 2);
  assert.deepEqual(result, await exercise("ethereum-usdc", single(route)));
});
