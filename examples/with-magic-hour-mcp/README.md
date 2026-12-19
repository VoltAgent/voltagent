# VoltAgent with Magic Hour MCP Integration

This example connects a [VoltAgent](https://voltagent.dev/) agent to [Magic Hour](https://magichour.ai)'s hosted Streamable HTTP [MCP server](https://magichour.ai/mcp) for image, video, and audio generation.

## Try Example

```bash
npm create voltagent-app@latest -- --example with-magic-hour-mcp
cd with-magic-hour-mcp
```

If you already have a checkout, open `examples/with-magic-hour-mcp` instead.

## Choose a tool set

- The default endpoint, `https://mcp.magichour.ai/?profile=core`, supports image generation, image-to-video, lip sync, speech, and checking an existing project.
- For credit estimates, music, voice cloning, or talking photos, add `MAGIC_HOUR_MCP_URL=https://mcp.magichour.ai/` to `.env` and restart the agent. This loads the full catalog.

Use only these Magic Hour URLs. The client sends your API key to the configured endpoint as a Bearer token.

## Prerequisites

- Node.js 24+ (matches the linked [Magic Hour VoltAgent guide](https://docs.magichour.ai/integration/voltagent))
- pnpm (or npm/yarn)
- An OpenAI API key (`OPENAI_API_KEY`) for the default `openai/gpt-4o-mini` model in `src/index.ts` (update `model` in `src/index.ts` and the corresponding provider API key if you prefer another provider)
- A [Magic Hour](https://magichour.ai) account and API key (create one at [API Keys](https://magichour.ai/developer?tab=api-keys))

## Setup

1. **Create Environment File:**
   Copy `.env.example` to `.env` and fill in your keys:

   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   MAGIC_HOUR_API_KEY=your_magic_hour_api_key_here
   ```

2. **Install Dependencies:**

   ```bash
   pnpm install
   ```

3. **Run the Agent:**

   ```bash
   pnpm dev
   ```

## Try the agent

Connect [VoltOps](https://console.voltagent.dev) to the local server at `http://127.0.0.1:3141` and open the chat for **Magic Hour MCP Agent**. Keep the server on loopback. It has no client authentication.

1. **Check connectivity.** “Call only `ping` and tell me whether Magic Hour is reachable.” This checks the connection. Use `get_account_info` to check the key. OpenAI usage can incur charges even when no media is generated.
2. **Check cost before creating.** With the full catalog, ask “Call only `estimate_image` with `tool` set to `ai-image-generator` and `image_count` set to 1. Leave model and resolution unset. How many credits would that cost? Stop after the estimate.”
3. **Create once.** If you accept the cost, ask “Call `generate_image` once for a studio product image of a matte black ceramic coffee mug. Set `image_count` to 1 and leave model and resolution unset. Give me the image project ID as soon as it is available.” Save the ID and media type. Generation spends Magic Hour credits.

### Resume a project

If the chat times out after you get an image ID, replace `<id>` below with that ID. This works with either tool set.

> Call only `wait_for_image_project` with `id` set to `<id>` and `timeout_seconds` set to 30. Report the status and the download link if ready. Do not create anything.

For video or audio, use `wait_for_video_project` or `wait_for_audio_project`. If the project is still running, check the same ID again. If you lost the ID, check [My Library](https://magichour.ai/my-library) before submitting another request.

Keep signed download links and the local conversation history in `.voltagent/memory.db` private.

## Resources

- [Magic Hour](https://magichour.ai)
- [Magic Hour MCP Overview](https://magichour.ai/mcp)
- [Magic Hour VoltAgent Integration Guide](https://docs.magichour.ai/integration/voltagent)
- [Magic Hour API Keys](https://magichour.ai/developer?tab=api-keys)
