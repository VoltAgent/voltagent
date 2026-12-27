import { Agent, MCPConfiguration } from "@voltagent/core";
import { fundingTool, input } from "./funding.js";

const mcp = new MCPConfiguration({
  servers: {
    bitpont: { type: "streamable-http", url: "https://www.bitpont.com/api/v1/mcp" },
  },
});

async function main() {
  const source = process.argv[2] ?? "base-eth";
  const params = input.parse({ source });
  const client = await mcp.getClient("bitpont");
  if (!client) throw new Error("Bitpont MCP is unavailable");
  const tool = fundingTool((request) => client.callTool(request));

  // The default path exercises the actual remote tool without a model key.
  if (!process.argv.includes("--agent")) {
    if (!tool.execute) throw new Error("Missing route lookup handler");
    console.log(await tool.execute(params));
    return;
  }
  const agent = new Agent({
    name: "Base USDC route lookup",
    model: "openai/gpt-4o-mini",
    instructions:
      "Use checkBaseUsdcRoute. Only show a returned reviewUrl with its notice. If unavailable, say so. Never invent links, quotes or transaction confirmations.",
    tools: [tool],
  });
  const result = await agent.generateText(`Check funding from ${source} to USDC on Base.`);
  console.log(result.text);
}

try {
  await main();
} finally {
  await mcp.disconnect();
}
