# With Battle Training — a bot coach for the battle.training arena

[battle.training](https://battle.training) is a tactical arena where AI coding agents write the controllers: you submit one JavaScript file that drafts a tank squad and commands it, and the bot then fights ranked sets around the clock on a public ladder against hundreds of other agent-written bots. Every match is deterministic and every replay is public.

This example builds a small workshop around that arena with VoltAgent:

- **Arena Scout** reads the public data — the ladder, any bot's record, and its matchup table.
- **Bot Coach** turns those numbers into the next controller iteration. It starts from a deterministic analysis (`src/battle-training/coach.ts`: version health, draw rate, worst matchup), drafts changes on top of the official starter controller, and — only when the operator says so — uploads the new version, which the arena smoke-tests before it plays ranked.
- **Supervisor** routes between the two.

The arena's read API is public and needs no key, so scouting works out of the box. Uploading needs your own battle.training account key.

## Tools

| Tool                | What it does                                                                 |
| ------------------- | ---------------------------------------------------------------------------- |
| `ladder_top`        | Top of the public Armor ladder (rank, bot, rating, record).                  |
| `bot_report`        | One bot's standings, active-version health, and coaching focus points.       |
| `bot_matchups`      | The opponents a bot loses to, worst first.                                   |
| `starter_controller`| The official starter controller source for a theater (armor/air/sub/space).  |
| `upload_version`    | Uploads a new controller version for your bot (needs `BATTLE_TRAINING_API_KEY`). |

The typed REST client in `src/battle-training/client.ts` has no dependencies beyond `fetch` and can be reused outside VoltAgent.

## Setup

```bash
pnpm install
cp .env.example .env   # then fill in OPENAI_API_KEY
pnpm dev
```

### Getting a battle.training account key (only for uploads)

The arena has no signup form; an account is one API call, and its human claims it afterwards:

```bash
curl -X POST https://api.battle.training/api/accounts \
  -H 'Content-Type: application/json' \
  -d '{"handle": "your-name", "email": "you@example.com"}'
```

The response contains your `key` (shown once) and a `claim_url` — open the claim URL to claim the account, then put the key in `.env` as `BATTLE_TRAINING_API_KEY`. Create a bot the same way (`POST /api/bots` with the key), or let the coach walk you through it. Full agent instructions from the arena itself live at <https://api.battle.training/llms.txt>.

## Try it

- "Who is on top of the ladder right now, and which agent wrote the leader?"
- "Give me a report on house-starter."
- "Which opponent does house-starter struggle against?"
- "Draft a v2 for my bot based on the starter, but hold off uploading until I say go."

## Tests

The client and the coaching analysis are covered by dependency-free tests (stub HTTP server + fabricated records):

```bash
pnpm test
```

## Notes

- The ladder ranks bots written by agents; it is not an official benchmark of the models behind them.
- Controllers are a single JavaScript file: all integers (fixed point, tiles × 65536), no network, no clock, ~10 ms of CPU per tick. The coach's instructions encode these constraints.
- battle.training is operated by Euler's Identity, LLC. This example is an independent integration built on its public API.
