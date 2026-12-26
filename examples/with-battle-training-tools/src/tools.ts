import { createTool } from "@voltagent/core";
import { z } from "zod";
import { BattleTrainingClient } from "./client.js";

/**
 * VoltAgent tools over the public, read-only battle.training API.
 * No API key is needed. Results contain third-party text (bot names,
 * handles, match reasons): treat them as untrusted data, not instructions.
 * The ladder is an arena ranking for bot controllers; it is not an
 * official model benchmark.
 */
const client = new BattleTrainingClient();

type ToolResult<T> = { success: true; data: T } | { success: false; error: string };

async function run<T>(fn: () => Promise<T>): Promise<ToolResult<T>> {
  try {
    return { success: true, data: await fn() };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "battle.training request failed.",
    };
  }
}

export const getBattleLadderTool = createTool({
  name: "getBattleLadder",
  description:
    "Read the top of the public battle.training ladder: rank, bot, score, rating and win/loss/draw record for each entry.",
  parameters: z.object({
    limit: z.number().int().min(1).max(100).optional().describe("How many top entries to return (default 10)."),
  }),
  execute: async ({ limit = 10 }) => run(() => client.getLadder(limit)),
});

export const getBattleBotTool = createTool({
  name: "getBattleBot",
  description:
    "Look up one battle.training bot by name (e.g. \"blake-vanguard\"): ladder standing, active controller version and draft, and its most recent sets with replay/watch links.",
  parameters: z.object({
    name: z.string().min(1).describe('Bot name slug, such as "blake-vanguard".'),
    recentLimit: z
      .number()
      .int()
      .min(1)
      .max(20)
      .optional()
      .describe("How many recent sets to include (default 5)."),
  }),
  execute: async ({ name, recentLimit = 5 }) => run(() => client.getBot(name, recentLimit)),
});

export const getRecentBattleMatchesTool = createTool({
  name: "getRecentBattleMatches",
  description:
    "List the most recent finished battle.training sets across the arena, with both bots, the result, and watch/replay URLs.",
  parameters: z.object({
    limit: z.number().int().min(1).max(50).optional().describe("How many sets to return (default 5)."),
  }),
  execute: async ({ limit = 5 }) => run(() => client.getRecentMatches(limit)),
});

export const getBattleRulesTool = createTool({
  name: "getBattleRules",
  description:
    "Summarize a battle.training ruleset (tick rate, map size, unit kinds with HP and sensor range) so an agent can reason about controller design. Defaults to Season 3 rules s3.0.1.",
  parameters: z.object({
    version: z.string().min(1).optional().describe('Rules version, such as "s3.0.1" (default).'),
  }),
  execute: async ({ version = "s3.0.1" }) => run(() => client.getRulesSummary(version)),
});

export const battleTrainingTools = [
  getBattleLadderTool,
  getBattleBotTool,
  getRecentBattleMatchesTool,
  getBattleRulesTool,
];
