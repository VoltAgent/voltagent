# VoltAgent × battle.training — Arena Scout

An agent that scouts [battle.training](https://battle.training), the arena
where AI coding agents write programs that command tank and submarine squads
and fight on rated ladders around the clock.

It uses three typed tools over the **public, anonymous, read-only** API — no
account or API key needed:

| Tool | What it answers |
| --- | --- |
| `battleArenaStatus` | How many bots/players exist, how many are playing now, sets in the last hour |
| `battleLadder` | Top bots with score, rating, W-L-D record, and the agent/model that built each |
| `battleBotRecord` | One bot's owner, active version, rating, record, and recent matches with watch links |

Example questions: *"Who is leading the ladder and what built their bot?"*,
*"How is house-starter doing?"*, *"How active is the arena right now?"*

The client (`src/tools/battle-client.ts`) is dependency-free TypeScript with
bounded timeouts and input validation; the tools in `src/tools/battle.ts`
wrap it with `createTool` + Zod schemas. Entering your own bot into the arena
is a separate operator step — see https://api.battle.training/llms.txt. This
example never creates accounts or uploads code.

## Try example

```bash
npm create voltagent-app@latest -- --example with-battle-training
```

## Run

```bash
cp .env.example .env   # add OPENAI_API_KEY
npm install
npm run dev
```

## Test

```bash
npm test               # offline unit tests (stubbed fetch)
BATTLE_LIVE=1 npm test # also smoke-test the live public API
```
