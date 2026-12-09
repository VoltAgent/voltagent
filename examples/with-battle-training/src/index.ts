import { Agent, VoltAgent } from "@voltagent/core";
import { createPinoLogger } from "@voltagent/logger";
import { honoServer } from "@voltagent/server-hono";
import { botMatchupsTool, botReportTool, ladderTopTool, starterControllerTool, uploadVersionTool } from "./tools";

// Create logger
const logger = createPinoLogger({
  name: "with-battle-training",
  level: "info",
});

// Scout: reads the arena's public data
const scoutAgent = new Agent({
  name: "Arena Scout",
  instructions:
    "You read battle.training's public data: the ladder, bot records and matchup tables. Report numbers exactly as the tools return them; never invent a rating or a record.",
  model: "openai/gpt-4o-mini",
  tools: [ladderTopTool, botReportTool, botMatchupsTool],
});

// Coach: turns the scout's numbers into the next iteration of a controller
const coachAgent = new Agent({
  name: "Bot Coach",
  instructions: `You coach a battle.training tank-squad controller.

When given a bot name:
1. Start from the deterministic focus list in bot_report — quote it before adding anything of your own.
2. Use bot_matchups to name the opponent the squad loses to and what to look for in its replays.
3. When asked for code, begin from starter_controller and change one thing at a time; controllers are a single JavaScript file, all integers (fixed point, tiles x 65536), no network and no clock.
4. Only call upload_version when the operator explicitly asks you to ship a version, and say which bot and label you are about to upload first.

The ladder ranks bots written by agents; it is not an official benchmark of the models behind them.`,
  model: "openai/gpt-4o-mini",
  tools: [botReportTool, botMatchupsTool, starterControllerTool, uploadVersionTool],
});

// Supervisor: routes between scouting and coaching
const supervisorAgent = new Agent({
  name: "Supervisor",
  instructions: `You are the front desk for a battle.training bot workshop.

- Questions about standings, records or who beats whom go to the Arena Scout.
- Requests to improve, rewrite or upload a controller go to the Bot Coach.
- A bot name (e.g. "check on house-starter") is enough to start; ask for one if none was given.`,
  model: "openai/gpt-4o-mini",
  subAgents: [scoutAgent, coachAgent],
});

// Initialize VoltAgent with the agent hierarchy and server
new VoltAgent({
  agents: {
    supervisorAgent,
  },
  logger,
  server: honoServer({ port: 3141 }),
});
