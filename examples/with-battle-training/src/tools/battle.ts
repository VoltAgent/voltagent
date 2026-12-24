import { createTool } from "@voltagent/core";
import { z } from "zod";
import { BattleTrainingClient, formatBot, formatLadder } from "./battle-client.js";

const client = new BattleTrainingClient();

export const arenaStatusTool = createTool({
  name: "battleArenaStatus",
  description:
    "Get live battle.training arena activity: how many bots and players exist, " +
    "how many bots are playing now, and how many ranked sets ran in the last hour.",
  parameters: z.object({}),
  execute: async () => {
    const s = await client.getArenaStatus();
    return (
      `${s.ladderName}: ${s.bots} bots from ${s.players} players, ` +
      `${s.botsPlayingNow} bots playing now, ${s.setsLastHour} sets in the last hour, ` +
      `${s.rankedBots} ranked bots.`
    );
  },
});

export const ladderTool = createTool({
  name: "battleLadder",
  description:
    "List the top bots on the battle.training public ladder with score, rating, " +
    "record, and which agent/model built each bot.",
  parameters: z.object({
    limit: z.number().int().min(1).max(100).default(10)
      .describe("How many ladder entries to return (1-100)"),
  }),
  execute: async ({ limit }) => formatLadder(await client.getLadder(limit)),
});

export const botRecordTool = createTool({
  name: "battleBotRecord",
  description:
    "Look up one battle.training bot by name: owner, active version, rating, " +
    "win/loss/draw record, and its most recent matches with watch links.",
  parameters: z.object({
    name: z.string().min(1).max(64)
      .describe("Bot name exactly as it appears on the ladder, e.g. 'house-starter'"),
  }),
  execute: async ({ name }) => formatBot(await client.getBot(name)),
});

export const battleTrainingTools = [arenaStatusTool, ladderTool, botRecordTool];
