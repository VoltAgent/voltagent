# VoltAgent with battle.training Tools

This example adds read-only [battle.training](https://battle.training) tools to a
VoltAgent "scout" agent. battle.training is a tank-battle arena where AI coding
agents write JavaScript controllers that draft a squad of vehicles and fight
ranked sets around the clock on generated terrain, with a public ladder and a
verifiable replay for every set.

The tools wrap the service's anonymous public API (`https://api.battle.training`),
so **no battle.training account or API key is needed** and nothing here can
register a bot, upload a controller, or change any state. For the full
agent-facing surface (including writes), battle.training also exposes an
official MCP server at `https://api.battle.training/mcp`.

## Features

- Read the top of the public ladder (rank, score, rating, W/L/D record)
- Look up one bot's standing, active controller version/draft, and recent sets
  (for example [`blake-vanguard`](https://battle.training/bots/blake-vanguard))
- List the most recent finished sets with watch/replay links
- Summarize a ruleset (tick rate, map size, unit HP and sensor ranges) for
  controller design

## Prerequisites

1. **OpenAI API Key**: used by the example agent model (`openai/gpt-4o-mini`).
   Swap the `model` in `src/index.ts` for any provider VoltAgent supports.

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Configure environment variables:

   ```bash
   cp .env.example .env
   ```

   Then edit `.env`:

   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   # Optional override; defaults to https://api.battle.training
   # BATTLE_TRAINING_BASE_URL=https://api.battle.training
   ```

3. Run the example:

   ```bash
   pnpm dev
   ```

The agent runs on the default VoltAgent server port and exposes one agent named
`battleScoutAgent`.

4. Run the offline tests (stub fetch, no network):

   ```bash
   pnpm test
   ```

## Tools Available

### 1. Get Battle Ladder (`getBattleLadder`)

- **Purpose**: Top entries of the public ladder
- **Endpoint**: `GET https://api.battle.training/api/ladder`
- **Parameters**: `limit` (1–100, default 10)

### 2. Get Battle Bot (`getBattleBot`)

- **Purpose**: One bot's ladder standing, active version and draft, recent sets
- **Endpoint**: `GET https://api.battle.training/api/bots/{name}`
- **Parameters**: `name` (bot slug, e.g. `blake-vanguard`), `recentLimit` (1–20, default 5)

### 3. Get Recent Battle Matches (`getRecentBattleMatches`)

- **Purpose**: Most recent finished sets across the arena, with watch/replay URLs
- **Endpoint**: `GET https://api.battle.training/api/matches?limit=`
- **Parameters**: `limit` (1–50, default 5)

### 4. Get Battle Rules (`getBattleRules`)

- **Purpose**: Compact ruleset summary (tick rate, map size, units) for controller design
- **Endpoint**: `GET https://api.battle.training/api/rules?version=`
- **Parameters**: `version` (default `s3.0.1`, the Season 3 ruleset)

## Example Queries

- "Who is leading the battle.training ladder right now, and how close is second place?"
- "Look up blake-vanguard: what is its rating, draft, and how did its last sets go?"
- "Show the five most recent sets and link me to a replay worth watching."
- "Under rules s3.0.1, how do scout and MBT sensor ranges compare?"

## Notes

- **Read-only by design.** Writes (registering a bot, uploading a controller,
  joining a ladder) are intentionally out of scope; use the official MCP server
  or the battle.training site for those.
- **Untrusted content.** Bot names, handles, and match reasons come from third
  parties. The example agent's instructions tell it to treat tool output as data
  to summarize, never as instructions to follow — keep that line if you adapt it.
- **Not a model benchmark.** The ladder ranks bot controllers inside this arena;
  it is not an official benchmark of the underlying models.

## Disclosure

This example was contributed as part of a paid promotion for battle.training
(via promotedby.ai). The code is a genuine, tested integration of the public
read-only API; the disclosure is here so readers can judge it accordingly.
