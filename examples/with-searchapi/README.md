# VoltAgent with SearchApi

A research agent that answers questions with sources from Google Search and Google News, using [SearchApi](https://www.searchapi.io).

## Use Case

Use it for questions about things that change, such as releases, companies or this week's news. The agent chooses between web and news search, can limit the search to a recent period, and ends each answer with the sources it used.

## Prerequisites

1. **SearchApi API Key**: Create one at [SearchApi](https://www.searchapi.io)
2. **OpenAI API Key**: Used by the example agent model

## Setup

1. Create a project from this example and install its packages:

   ```bash
   npm create voltagent-app@latest -- --example with-searchapi
   cd with-searchapi
   npm install
   ```

2. Copy the environment file, then replace both placeholders in `.env` with your keys:

   ```bash
   cp .env.example .env
   ```

3. Run the example:

   ```bash
   npm run dev
   ```

The agent runs at `http://localhost:3141` and is named `searchapi-research-agent`.

## Example Queries

- "What was announced about AI agent frameworks this week?"
- "Which databases support vector search? Compare three of them."
- "What did the press write about electric ferries in the last month?"

## Tools Available

| Tool         | Searches                                                 | Meant for                                  |
| ------------ | -------------------------------------------------------- | ------------------------------------------ |
| `searchWeb`  | [Google Search](https://www.searchapi.io/docs/google)    | Facts, documentation, products, background |
| `searchNews` | [Google News](https://www.searchapi.io/docs/google-news) | Recent events, launches, announcements     |

Both take the same parameters:

- `query`: What to search for
- `timePeriod` (optional): `last_hour`, `last_day`, `last_week`, `last_month` or `last_year`

Each result has a `title` and `url`, plus `site`, `date` and `snippet` when Google shows them.

## Test a Tool Without the Model

With the example running, call a tool directly:

```bash
curl -X POST http://localhost:3141/tools/searchNews/execute \
  -H "Content-Type: application/json" \
  -d '{"input": {"query": "AI agent frameworks", "timePeriod": "last_week"}}'
```

`npm test` checks both tools against prepared answers. It needs no key and makes no requests.

## Good to Know

- A failed search returns `{ "error": "..." }` with a short reason, such as a missing key or no answer within 30 seconds. The agent is told to pass it on instead of answering from memory.
- Google often returns links as `google.com/goto` redirects, above all in news results. The tools return them unchanged, so opening one can show a Google page first. `site` names the site that Google shows for the result.
- Searches use SearchApi's default country and language. To change them, set `gl` and `hl` next to the other parameters in `src/tools.ts`.
