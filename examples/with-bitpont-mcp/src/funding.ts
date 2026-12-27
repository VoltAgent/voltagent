import { createTool } from "@voltagent/core";
import { z } from "zod";

const eth = "0x0000000000000000000000000000000000000000";
const baseUsdc = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const ethereumUsdc = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const swap = "/swap/base/eth/usdc/";
const bridge = "/bridge/ethereum/usdc/base/usdc/";

export const input = z.object({ source: z.enum(["base-eth", "ethereum-usdc"]) }).strict();
type Call = (request: {
  name: string;
  arguments: Record<string, unknown>;
}) => Promise<{ content: unknown }>;

// VoltAgent wraps the full MCP CallToolResult in content. Only use structured
// catalogue fields and never forward tool text or an arbitrary remote URL.
const reply = z.object({
  isError: z.literal(false).optional(),
  structuredContent: z.object({ state: z.literal("available"), data: z.unknown() }),
});
const market = z.object({
  network: z.literal("base"),
  workspace: z.literal(swap),
  from: z.object({ address: z.literal(eth) }),
  to: z.object({ address: z.literal(baseUsdc) }),
});
const routes = z.object({
  items: z.tuple([
    z.object({
      path: z.literal(bridge),
      from: z.object({ chainId: z.literal("evm:1"), address: z.literal(ethereumUsdc) }),
      to: z.object({ chainId: z.literal("evm:8453"), address: z.literal(baseUsdc) }),
    }),
  ]),
});

export function fundingTool(call: Call) {
  return createTool({
    name: "checkBaseUsdcRoute",
    description: "Check a published route from ETH on Base or USDC on Ethereum to USDC on Base.",
    parameters: input,
    execute: async (params) => {
      const { source } = input.parse(params);
      const isSwap = source === "base-eth";
      const request = isSwap
        ? {
            name: "bitpont_swapMarketWorkflow",
            arguments: { network: "base", from: eth, to: baseUsdc },
          }
        : {
            name: "bitpont_bridgeRouteSearch",
            arguments: {
              sourceNetwork: "ethereum",
              destinationNetwork: "base",
              from: ethereumUsdc,
              to: baseUsdc,
              limit: 1,
            },
          };
      const result = reply.safeParse((await call(request)).content);
      const schema = isSwap ? market : routes;
      if (!result.success || !schema.safeParse(result.data.structuredContent.data).success) {
        return { available: false };
      }
      return {
        available: true,
        reviewUrl: isSwap
          ? "https://www.bitpont.com/swap/base/eth/usdc/"
          : "https://www.bitpont.com/bridge/ethereum/usdc/base/usdc/",
        notice:
          "Catalogue match only. Review the live quote, fees and recipient on Bitpont. No funds moved.",
      };
    },
  });
}
