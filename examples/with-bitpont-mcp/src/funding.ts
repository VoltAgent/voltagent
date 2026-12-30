import { parseArgs } from "node:util";
import { createTool } from "@voltagent/core";
import { z } from "zod";

const eth = "0x0000000000000000000000000000000000000000";
const baseUsdc = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const ethereumUsdc = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const swap = "/swap/base/eth/usdc/";
const bridge = "/bridge/ethereum/usdc/base/usdc/";

export const input = z.object({ source: z.enum(["base-eth", "ethereum-usdc"]) }).strict();
type Source = z.infer<typeof input>["source"];
type Review = { available: true; reviewUrl: string; notice: string };

export function parseLookup(args: string[]) {
  const { values, positionals } = parseArgs({
    args,
    options: { agent: { type: "boolean" } },
    allowPositionals: true,
  });
  if (positionals.length > 1) throw new Error("Specify a single funding source");
  const { source } = input.parse({ source: positionals[0] ?? "base-eth" });
  return { source, agent: values.agent ?? false };
}

type Call = (request: {
  name: "bitpont_spotPairSearch" | "bitpont_bridgeRouteSearch";
  arguments: Record<string, unknown>;
}) => Promise<{ content: unknown }>;

// VoltAgent wraps the full MCP CallToolResult in content. Only use structured
// catalogue fields and never forward tool text or an arbitrary remote URL.
const errorReply = z.object({ isError: z.literal(true) });

function assertSuccessfulContent(content: unknown): asserts content is Record<string, unknown> {
  if (errorReply.safeParse(content).success) {
    throw new Error("Bitpont catalogue lookup failed");
  }
}
const reply = z.object({
  isError: z.literal(false).optional(),
  structuredContent: z.object({
    state: z.literal("available"),
    data: z.object({
      total: z.literal(1),
      nextOffset: z.null(),
      items: z.tuple([z.unknown()]),
    }),
  }),
});
const destination = z.object({ chainId: z.literal("evm:8453"), address: z.literal(baseUsdc) });
const market = z.object({
  network: z.literal("base"),
  path: z.literal(swap),
  from: z.object({ chainId: z.literal("evm:8453"), address: z.literal(eth) }),
  to: destination,
});
const route = z.object({
  path: z.literal(bridge),
  from: z.object({ chainId: z.literal("evm:1"), address: z.literal(ethereumUsdc) }),
  to: destination,
});

export function fundingTool(
  call: Call,
  selection?: { source: Source; accept: (r: Review) => void; fail: () => void },
) {
  return createTool({
    name: "checkBaseUsdcRoute",
    description: "Check a published route from ETH on Base or USDC on Ethereum to USDC on Base.",
    parameters: input,
    execute: async (params) => {
      const { source } = input.parse(params);
      if (selection && source !== selection.source) return { available: false };
      const isSwap = source === "base-eth";
      const request: Parameters<Call>[0] = isSwap
        ? {
            name: "bitpont_spotPairSearch",
            arguments: { network: "base", from: eth, to: baseUsdc, limit: 2 },
          }
        : {
            name: "bitpont_bridgeRouteSearch",
            arguments: {
              sourceNetwork: "ethereum",
              destinationNetwork: "base",
              from: ethereumUsdc,
              to: baseUsdc,
              limit: 2,
            },
          };
      let content: unknown;
      try {
        content = (await call(request)).content;
        assertSuccessfulContent(content);
      } catch (error) {
        // Agent runtimes can catch tool errors and continue generating text.
        selection?.fail();
        throw error;
      }
      const result = reply.safeParse(content);
      const schema = isSwap ? market : route;
      if (
        !result.success ||
        !schema.safeParse(result.data.structuredContent.data.items[0]).success
      ) {
        return { available: false };
      }
      const review: Review = {
        available: true,
        reviewUrl: isSwap
          ? "https://www.bitpont.com/swap/base/eth/usdc/"
          : "https://www.bitpont.com/bridge/ethereum/usdc/base/usdc/",
        notice:
          "Catalogue match only. Review the live quote, fees and recipient on Bitpont. No funds moved.",
      };
      selection?.accept({ ...review });
      return review;
    },
  });
}

// Keep model-generated prose out of the CLI, even if the model skips the tool.
export async function agentLookup(
  source: Source,
  call: Call,
  run: (tool: ReturnType<typeof fundingTool>) => Promise<unknown>,
) {
  let match: Review | undefined;
  let failed = false;
  // The source is fixed for this run. Concurrent calls share one public request.
  let pending: ReturnType<Call> | undefined;
  const callOnce: Call = (request) => {
    pending ??= Promise.resolve()
      .then(() => call(request))
      .then((response) => {
        // Validate the MCP envelope before VoltAgent can convert a tool error
        // into a normal tool result during agent execution.
        assertSuccessfulContent(response.content);
        return response;
      });
    return pending;
  };
  const tool = fundingTool(callOnce, {
    source,
    fail: () => {
      failed = true;
    },
    accept: (review) => {
      match = review;
    },
  });
  await run(tool);
  if (!match && failed) throw new Error("Bitpont catalogue lookup failed");
  return match ?? { available: false };
}
