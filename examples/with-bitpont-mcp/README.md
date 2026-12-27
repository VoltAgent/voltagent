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

The source defaults to `base-eth`. The `--agent` flag can come before or after the source. Agent mode prints only a validated tool result for your chosen source. If the model skips the tool or chooses the wrong source, the lookup reports that no match was verified.

## How it works

The [hosted Bitpont MCP server](https://www.bitpont.com/help/ai-agents/connect-bitpont-mcp/) uses Streamable HTTP. The example sends only fixed public asset identifiers and network names. It checks the response against the expected assets and page path before returning a URL. An unsupported or ambiguous result produces no link. The example disconnects in a finally block.

The lookup only checks catalogue coverage. Availability and amounts require a live quote. Bitpont can earn fees if you choose to complete a swap or bridge. Check the recipient, network and costs before approving anything in your own wallet. This example cannot prepare, sign or submit a transaction.
