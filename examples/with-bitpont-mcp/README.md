# Check Base USDC funding routes with VoltAgent and Bitpont MCP

This example wraps two read-only MCP lookups in one VoltAgent tool. It checks whether an ETH swap on Base or a USDC bridge from Ethereum is listed. A matching result includes a link for a person to review on Bitpont.

## Run a lookup

From this directory, install dependencies with `pnpm install`. If you are working in the monorepo, build the local core package and its dependencies first.

```sh
pnpm dev base-eth
pnpm dev ethereum-usdc
pnpm test
pnpm build
```

By default the CLI calls the tool directly. It needs no model key or wallet. Set `OPENAI_API_KEY` in your environment and add `--agent` to either lookup to run the same tool through a model. Model usage can incur charges.

The source defaults to `base-eth`. The `--agent` flag can come before or after the source. Agent mode prints only a validated tool result for your chosen source. An empty result, skipped tool or wrong source produces `{ available: false }`. A transport failure or MCP error reply fails the lookup in either mode and the CLI exits with a nonzero status.

## How it works

The client connects to the [read-only Bitpont MCP endpoint](https://www.bitpont.com/developers/mcp-endpoints/readonly/) over Streamable HTTP. The agent sees a single tool, `checkBaseUsdcRoute`. Each lookup calls one named method directly, so the example does not need to load the full tool catalogue.

| Source | MCP method | Expected route |
| --- | --- | --- |
| `base-eth` | `bitpont_spotPairSearch` | ETH on Base to USDC on Base |
| `ethereum-usdc` | `bitpont_bridgeRouteSearch` | USDC on Ethereum to USDC on Base |

Each request uses fixed network and token identifiers and asks for up to two matches. A review link requires exactly one match, no further page, and the expected chain IDs, asset addresses and path. The example disconnects in a finally block.

The lookup only checks catalogue coverage. Availability and amounts require a live quote. Bitpont can earn fees if you choose to complete a swap or bridge. Check the recipient, network and costs before approving anything in your own wallet. This example cannot prepare, sign or submit a transaction.
