import { Agent, MCPConfiguration } from "@voltagent/core";
import { agentLookup, fundingTool, parseLookup } from "./funding.js";

const mcp = new MCPConfiguration({
  servers: {
    bitpont: { type: "streamable-http", url: "https://www.bitpont.com/api/v1/mcp/readonly" },
  },
});

async function main() {
  const { source, agent: useAgent } = parseLookup(process.argv.slice(2));
  const client = await mcp.getClient("bitpont");
  if (!client) throw new Error("Bitpont MCP is unavailable");
  const call: Parameters<typeof fundingTool>[0] = (request) => client.callTool(request);

  // The default path exercises the actual remote tool without a model key.
  if (!useAgent) {
    const tool = fundingTool(call);
    if (!tool.execute) throw new Error("Missing route lookup handler");
    console.log(await tool.execute({ source }));
    return;
  }
  const result = await agentLookup(source, call, async (tool) => {
    const agent = new Agent({
      name: "Base USDC route lookup",
      model: "openai/gpt-4o-mini",
      maxSteps: 1,
      instructions: "Call checkBaseUsdcRoute once with the requested source.",
      tools: [tool],
    });
    await agent.generateText(`Check funding from ${source} to USDC on Base.`);
  });
  console.log(result);
}

try {
  await main();
} finally {
  await mcp.disconnect();
}
