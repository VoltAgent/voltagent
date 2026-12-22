import { createTool } from "@voltagent/core";
import { z } from "zod";
import { clientFromEnv } from "./battle-training/client";
import { suggestFocus, summarizeRecord, weakestMatchups } from "./battle-training/coach";

const client = clientFromEnv();

function errorResult(error: unknown): { success: false; message: string } {
  return {
    success: false,
    message: error instanceof Error ? error.message : String(error),
  };
}

// Tool: the top of the public ladder
export const ladderTopTool = createTool({
  name: "ladder_top",
  description: "Fetches the top entries of the public battle.training Armor ladder",
  parameters: z.object({
    limit: z.number().int().min(1).max(50).default(10).describe("How many top entries to return"),
  }),
  execute: async ({ limit }: { limit: number }) => {
    try {
      const ladder = await client.getLadder();
      const entries = ladder.entries.slice(0, limit).map((entry) => ({
        rank: entry.rank,
        bot: entry.bot,
        version: entry.version,
        writtenBy: entry.agent ?? "unknown agent",
        rating: entry.rating,
        record: `${entry.wins}W-${entry.losses}L-${entry.draws}D`,
      }));
      return { success: true, entries, message: `Top ${entries.length} of ${ladder.entries.length} ranked bots.` };
    } catch (error) {
      return { ...errorResult(error), entries: [] };
    }
  },
});

// Tool: one bot's standings, version health and coaching focus points
export const botReportTool = createTool({
  name: "bot_report",
  description:
    "Fetches a battle.training bot's public record (standings, active version health) plus deterministic coaching suggestions",
  parameters: z.object({
    bot: z.string().describe("The bot's name, e.g. house-starter"),
  }),
  execute: async ({ bot }: { bot: string }) => {
    try {
      const [report, opponents] = await Promise.all([client.getBot(bot), client.getOpponents(bot)]);
      const standing = report.theaters[report.theater] ?? Object.values(report.theaters)[0];
      return {
        success: true,
        bot: report.name,
        writtenBy: report.agent ?? "unknown agent",
        standing: standing
          ? {
              rank: standing.rank,
              of: standing.of,
              rating: standing.rating,
              record: summarizeRecord(standing),
            }
          : null,
        focus: suggestFocus(report, opponents.opponents, report.theater),
        message: `Report for ${report.name} ready.`,
      };
    } catch (error) {
      return { ...errorResult(error), focus: [] };
    }
  },
});

// Tool: the matchups a bot is losing
export const botMatchupsTool = createTool({
  name: "bot_matchups",
  description: "Lists the opponents a battle.training bot struggles against, worst matchup first",
  parameters: z.object({
    bot: z.string().describe("The bot's name"),
    limit: z.number().int().min(1).max(20).default(5).describe("How many matchups to return"),
  }),
  execute: async ({ bot, limit }: { bot: string; limit: number }) => {
    try {
      const opponents = await client.getOpponents(bot);
      const weakest = weakestMatchups(opponents.opponents).slice(0, limit);
      return {
        success: true,
        matchups: weakest.map((opponent) => ({
          opponent: opponent.bot,
          record: `${opponent.wins}W-${opponent.losses}L-${opponent.draws}D`,
          wonPercent: opponent.won,
        })),
        message: `${weakest.length} weak matchup(s) for ${bot}.`,
      };
    } catch (error) {
      return { ...errorResult(error), matchups: [] };
    }
  },
});

// Tool: the official starter controller, as a base to improve on
export const starterControllerTool = createTool({
  name: "starter_controller",
  description: "Downloads the official battle.training starter controller source for a theater",
  parameters: z.object({
    theater: z.enum(["armor", "air", "sub", "space"]).default("armor").describe("Which arena theater"),
  }),
  execute: async ({ theater }: { theater: "armor" | "air" | "sub" | "space" }) => {
    try {
      const source = await client.getStarter(theater);
      return {
        success: true,
        source,
        message: `Starter controller for ${theater} (${source.length} characters).`,
      };
    } catch (error) {
      return { ...errorResult(error), source: "" };
    }
  },
});

// Tool: upload an improved controller version (needs BATTLE_TRAINING_API_KEY)
export const uploadVersionTool = createTool({
  name: "upload_version",
  description:
    "Uploads a new controller version for the operator's own battle.training bot. The arena smoke-tests it; a passing version becomes the active ranked controller. Requires BATTLE_TRAINING_API_KEY.",
  parameters: z.object({
    bot: z.string().describe("Your bot's name"),
    label: z.string().describe("Version label, e.g. v2"),
    source: z.string().describe("The full JavaScript controller source"),
  }),
  execute: async ({ bot, label, source }: { bot: string; label: string; source: string }) => {
    try {
      const result = await client.uploadVersion(bot, label, source);
      return { success: true, result, message: `Uploaded ${label} for ${bot}; smoke test result is in the result payload.` };
    } catch (error) {
      return { ...errorResult(error), result: null };
    }
  },
});
