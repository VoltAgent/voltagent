<div align="center">
<a href="https://voltagent.dev/">
<img width="1800" alt="435380213-b6253409-8741-462b-a346-834cd18565a9" src="https://github.com/user-attachments/assets/452a03e7-eeda-4394-9ee7-0ffbcf37245c" />
</a>

<br/>
<br/>

<div align="center">
    <a href="https://voltagent.dev">Home Page</a> |
    <a href="https://voltagent.dev/docs/">Documentation</a> |
    <a href="https://github.com/voltagent/voltagent/tree/main/examples">Examples</a> |
    <a href="https://s.voltagent.dev/discord">Discord</a> |
    <a href="https://voltagent.dev/blog/">Blog</a>
</div>
</div>

<br/>

<div align="center">
    <strong>VoltAgent is an open source TypeScript framework for building and orchestrating AI agents.</strong><br>
Escape the limitations of no-code builders and the complexity of starting from scratch.
    <br />
    <br />
</div>

<div align="center">

[![npm version](https://img.shields.io/npm/v/@voltagent/core.svg)](https://www.npmjs.com/package/@voltagent/core)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.0-4baaaa.svg)](CODE_OF_CONDUCT.md)
[![Discord](https://img.shields.io/discord/1361559153780195478.svg?label=&logo=discord&logoColor=ffffff&color=7389D8&labelColor=6A7EC2)](https://s.voltagent.dev/discord)
[![Twitter Follow](https://img.shields.io/twitter/follow/voltagent_dev?style=social)](https://twitter.com/voltagent_dev)

</div>

<br/>

<div align="center">
<a href="https://voltagent.dev/">
<img width="896" alt="VoltAgent Schema" src="https://github.com/user-attachments/assets/f0627868-6153-4f63-ba7f-bdfcc5dd603d" />
</a>

</div>

## VoltAgent + Floo MCP Example

This example demonstrates how to integrate VoltAgent with the Floo Model Context Protocol (MCP) server, allowing your agent to deploy and manage production web apps on Floo: hosting, Postgres, auth, scheduled jobs and storage, managed through MCP.

Floo's MCP server is remote and hosted, so there is nothing to install or run locally. The agent connects to it over Streamable HTTP and authenticates with a Floo API key.

## Features

- **Floo MCP Integration:** Shows how to configure `MCPConfiguration` for the remote Floo MCP server at `https://api.getfloo.com/mcp`.
- **Deploy and Manage Apps:** Use Floo tools such as `list_orgs`, `list_apps`, `create_app`, `plan_deploy`, `list_deploys`, `get_logs`, and `set_env_var` from your agent.
- **Bearer Authentication:** Authenticate with your Floo API key in the `FLOO_KEY` environment variable, sent as an `Authorization: Bearer` header (the same pattern as the Hugging Face MCP example).

## Prerequisites

- Node.js (v20 or later recommended)
- pnpm (or npm/yarn)
- An OpenAI API key (or setup for another supported LLM provider)
- A Floo API key (see the [Floo MCP guide](https://getfloo.com/docs/guides/mcp))

## Setup

1. **Create Environment File:**
   Create a `.env` file in the `examples/with-floo-mcp` directory:

   ```env
   # .env
   FLOO_KEY=your_floo_api_key
   OPENAI_API_KEY=your_openai_api_key
   ```

   Replace the values with your actual Floo API key and OpenAI API key.

2. **Install Dependencies:**

   ```bash
   pnpm install
   # or npm install / yarn install
   ```

## Running the Agent

Start the agent in development mode:

```bash
pnpm dev
# or npm run dev / yarn dev
```

You should see logs indicating the Floo MCP connection and tool fetching, followed by the standard VoltAgent startup message.

## Interacting with the Agent

1. Open the VoltOps LLM Observability platform: [`https://console.voltagent.dev`](https://console.voltagent.dev)
2. Find the agent named `Floo MCP Agent`
3. Click on the agent name, then click the chat icon
4. Try sending messages such as:
   - "List my Floo organizations and apps"
   - "Create a new app on Floo and plan a deploy for it"
   - "Show me the logs from the latest deploy"

The agent will use the Floo MCP tools to perform these actions.

## Understanding the Integration

In the `src/index.ts` file, you'll see how the MCP configuration is set up:

```typescript
const flooMcpConfig = new MCPConfiguration({
  servers: {
    floo: {
      type: "http",
      url: "https://api.getfloo.com/mcp",
      requestInit: {
        headers: { Authorization: `Bearer ${process.env.FLOO_KEY}` },
      },
    },
  },
});
```

This configuration connects to Floo's remote MCP server (Streamable HTTP transport) and authenticates using your Floo API key. Floo also supports OAuth authentication for its MCP server; see the [Floo MCP guide](https://getfloo.com/docs/guides/mcp) for details.

## Customizing the Integration

To use a different Floo account or organization, update the `FLOO_KEY` in your `.env` file with a key for that account. The tools the agent can call are scoped to what that key is allowed to access.
