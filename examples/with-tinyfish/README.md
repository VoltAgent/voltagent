# VoltAgent with TinyFish

This example gives a VoltAgent agent two web tools backed by [TinyFish](https://www.tinyfish.ai): search the web, then read the pages it finds.

## Tools

### `tinyfishSearch`

Calls [TinyFish Search](https://docs.tinyfish.ai/tinysearch) and returns results with title, URL, snippet and date when known.

- `query`: search query
- `location` (optional): two-letter country code, such as `US`
- `language` (optional): language code, such as `en`
- `maxResults` (optional): 1 to 10, default 5

### `tinyfishFetch`

Calls [TinyFish Fetch](https://docs.tinyfish.ai/tinyfetch) and returns each page's title and main text as Markdown. JavaScript-heavy pages are rendered in a browser when needed. Pages that fail are listed in `errors` instead of failing the whole call.

- `urls`: one to ten http(s) URLs

Both tools send an `X-TF-Client-Name: voltagent` header so TinyFish can see which integration a request came from. Remove it in `src/tools.ts` if you prefer.

## Prerequisites

1. **TinyFish API key**: create one at [agent.tinyfish.ai/api-keys](https://agent.tinyfish.ai/api-keys)
2. **OpenAI API key**: for the model

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Add your keys:

   ```bash
   cp .env.example .env
   ```

   ```env
   OPENAI_API_KEY=your_actual_openai_api_key
   TINYFISH_API_KEY=your_actual_tinyfish_api_key
   ```

3. Run the example:

   ```bash
   pnpm dev
   ```

The agent is served at `http://localhost:3141`.

## Example queries

- "What changed in the latest Node.js release? Cite the release notes."
- "Find three recent articles about WebGPU support in browsers and summarize them."
- "Read https://nodejs.org/en/about and summarize the project's goals."
