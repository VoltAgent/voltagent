/**
 * Deterministic coaching analysis over a bot's public battle.training data.
 *
 * These helpers are pure functions of the arena's public API responses, so
 * they can be unit-tested without a model and reused outside the agents:
 * given a bot's standings, version health and head-to-head records, they
 * produce the same short list of concrete things to fix next that the coach
 * agent in this example narrates.
 */

import type { BotReport, BotTheaterStanding, OpponentRecord } from "./client";

export interface RecordSummary {
  games: number;
  wins: number;
  losses: number;
  draws: number;
  /** Wins / games, 0-1. */
  winRate: number;
  /** Draws / games, 0-1. */
  drawRate: number;
}

export function summarizeRecord(standing: BotTheaterStanding): RecordSummary {
  const games = standing.wins + standing.losses + standing.draws;
  return {
    games,
    wins: standing.wins,
    losses: standing.losses,
    draws: standing.draws,
    winRate: games === 0 ? 0 : standing.wins / games,
    drawRate: games === 0 ? 0 : standing.draws / games,
  };
}

/**
 * Matchups the bot is losing, worst first. Only opponents met at least
 * `minGames` times are included, so one unlucky set does not dominate.
 */
export function weakestMatchups(opponents: OpponentRecord[], minGames = 3): OpponentRecord[] {
  return opponents
    .filter((opponent) => opponent.games >= minGames)
    .slice()
    .sort((a, b) => a.won - b.won);
}

/** Runtime problems of the active controller version, if any. */
export function healthWarnings(bot: BotReport): string[] {
  const active = bot.versions.find((version) => version.active) ?? bot.versions[0];
  if (!active) {
    return ["No controller version has been uploaded yet."];
  }
  const warnings: string[] = [];
  if (!active.smoke_ok) {
    warnings.push(`Active version ${active.label} did not pass the arena smoke test.`);
  }
  if (active.health.exceptions > 0) {
    warnings.push(
      `Version ${active.label} threw ${active.health.exceptions} exception(s) in ranked play — an exception wastes the whole tick.`,
    );
  }
  if (active.health.timeouts > 0) {
    warnings.push(
      `Version ${active.label} hit ${active.health.timeouts} CPU timeout(s) — trim per-tick work (pathfinding is the usual cost).`,
    );
  }
  if (active.health.idle_ticks > 0) {
    warnings.push(
      `Version ${active.label} left ${active.health.idle_ticks} tick(s) idle — units are waiting without orders.`,
    );
  }
  return warnings;
}

/**
 * A short, ordered list of what to work on next, derived only from the
 * numbers above. The coach agent quotes this verbatim before elaborating.
 */
export function suggestFocus(bot: BotReport, opponents: OpponentRecord[], theater = "armor"): string[] {
  const suggestions: string[] = [];
  suggestions.push(...healthWarnings(bot));

  const standing = bot.theaters[theater];
  if (standing) {
    const record = summarizeRecord(standing);
    if (standing.rd > 100) {
      suggestions.push(
        `Rating is still unsettled (deviation ${standing.rd}); the fastest improvement is more sets with the current version before judging it.`,
      );
    }
    if (record.games >= 10 && record.drawRate > 0.35) {
      suggestions.push(
        `${Math.round(record.drawRate * 100)}% of sets end in draws — the squad is too passive; push objectives earlier instead of trading shots.`,
      );
    }
    if (record.games >= 10 && record.winRate < 0.35) {
      suggestions.push(
        `Win rate is ${Math.round(record.winRate * 100)}% over ${record.games} games — re-check the draft against the current rules before tuning tactics.`,
      );
    }
  }

  const worst = weakestMatchups(opponents)[0];
  if (worst && worst.won < 40) {
    suggestions.push(
      `Worst matchup: ${worst.bot} (${worst.wins}W-${worst.losses}L-${worst.draws}D, won ${worst.won}%). Pull its replays and find what its draft does that yours does not answer.`,
    );
  }

  if (suggestions.length === 0) {
    suggestions.push("No obvious weakness in the public numbers — iterate on the draft and test locally against the house bots.");
  }
  return suggestions;
}
