# VoltAgent with SerpApi Search

This example gives a VoltAgent agent access to organic web search results from SerpApi using Node.js's built-in `fetch`.

## Setup

You need Node.js 20+, pnpm, an OpenAI API key, and a SerpApi API key. From this example directory:

```bash
pnpm install
cp .env.example .env
```

Set `OPENAI_API_KEY` and `SERPAPI_API_KEY` in `.env`. If you're working in a fresh VoltAgent checkout, build the example's workspace dependencies before starting the agent:

```bash
pnpm --filter 'voltagent-example-with-serpapi-search^...' build
```

Start the agent:

```bash
pnpm dev
```

## Usage

The server listens on port `3141` by default. Ask the agent to search for current information and cite the sources it uses:

```bash
curl http://localhost:3141/agents/serpapi-search-agent/text \
  -H 'Content-Type: application/json' \
  -d '{"input":"Search the web for the latest stable Node.js release and link to its release notes."}'
```

The `serpapiSearch` tool uses `google_light` by default. Ask the agent to use `search_index` for SerpApi's own web index or `google` for Google Search. The tool returns up to five organic results by default (up to ten when requested). A search with no matches returns an empty list.
