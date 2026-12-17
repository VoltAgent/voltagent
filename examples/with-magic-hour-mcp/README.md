# VoltAgent with Magic Hour MCP Integration

This example connects a [VoltAgent](https://voltagent.dev/) agent to [Magic Hour](https://magichour.ai)'s hosted Streamable HTTP [MCP server](https://magichour.ai/mcp) (`https://mcp.magichour.ai/`) for AI video, image, and audio generation—including image-to-video, text-to-video, face swap, lip sync, talking photo, voice cloning, and sound effects.

## Try Example

```bash
npm create voltagent-app@latest -- --example with-magic-hour-mcp
```

## Features

- **Hosted Streamable HTTP MCP:** Connects directly to `https://mcp.magichour.ai/?profile=core` (a compact core toolset; omit `?profile=core` for the full tool catalog) with zero local server setup.
- **Multimodal Media Workflows:** Generate images, animate product photos into videos, create lip-synced avatars, and generate voice/SFX/music from natural-language prompts.
- **Bearer API Key Auth:** Reads `MAGIC_HOUR_API_KEY` from your environment and sends it in the `Authorization: Bearer` header.
- **Local Loopback Server:** Binds the local Hono server to `127.0.0.1:3141` so unauthenticated requests are restricted to localhost.

## Prerequisites

- Node.js 24+ (matches the linked [Magic Hour VoltAgent guide](https://docs.magichour.ai/integration/voltagent))
- pnpm (or npm/yarn)
- An OpenAI API key (`OPENAI_API_KEY`) for the default `openai/gpt-4o-mini` model in `src/index.ts` (update `model` in `src/index.ts` and the corresponding provider API key if you prefer another provider)
- A [Magic Hour](https://magichour.ai) account and API key (create one at [https://magichour.ai/developer?tab=api-keys](https://magichour.ai/developer?tab=api-keys))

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

## Example Prompts

- `"Generate a clean studio product image of a matte black ceramic coffee mug."`
- `"Animate this product image into a 5-second video with a slow camera push-in: <public image URL>"`
- `"Check the status of Magic Hour project <project_id> and return the download URL."`

## Resources

- [Magic Hour](https://magichour.ai)
- [Magic Hour MCP Overview](https://magichour.ai/mcp)
- [Magic Hour VoltAgent Integration Guide](https://docs.magichour.ai/integration/voltagent)
- [Magic Hour API Keys](https://magichour.ai/developer?tab=api-keys)
