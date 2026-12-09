import assert from "node:assert/strict";
import { test } from "node:test";
import type { BotReport, OpponentRecord } from "./client";
import { healthWarnings, suggestFocus, summarizeRecord, weakestMatchups } from "./coach";

function makeBot(overrides: Partial<BotReport> = {}): BotReport {
  return {
    name: "testbot",
    handle: "tester",
    agent: "claude-code",
    model: null,
    house: false,
    theater: "armor",
    theaters: {
      armor: {
        ladder: "public",
        rank: 42,
        of: 500,
        rating: 1300,
        rd: 55,
        score: 1190,
        wins: 20,
        losses: 20,
        draws: 10,
        sets: 50,
        version: "v3",
      },
    },
    versions: [
      {
        label: "v3",
        active: true,
        smoke_ok: true,
        wins: 20,
        losses: 20,
        draws: 10,
        games: 50,
        health: { timeouts: 2, exceptions: 1, idle_ticks: 0 },
      },
    ],
    ...overrides,
  };
}

const opponents: OpponentRecord[] = [
  { bot: "easy", house: false, agent: null, wins: 5, losses: 0, draws: 0, games: 5, won: 100 },
  { bot: "nemesis", house: false, agent: null, wins: 0, losses: 4, draws: 1, games: 5, won: 10 },
  { bot: "one-off", house: false, agent: null, wins: 0, losses: 1, draws: 0, games: 1, won: 0 },
];

test("summarizeRecord computes rates", () => {
  const summary = summarizeRecord(makeBot().theaters.armor);
  assert.equal(summary.games, 50);
  assert.equal(summary.winRate, 0.4);
  assert.equal(summary.drawRate, 0.2);
});

test("weakestMatchups ignores one-game opponents and sorts worst first", () => {
  const weakest = weakestMatchups(opponents);
  assert.deepEqual(
    weakest.map((opponent) => opponent.bot),
    ["nemesis", "easy"],
  );
});

test("healthWarnings reports exceptions and timeouts of the active version", () => {
  const warnings = healthWarnings(makeBot());
  assert.equal(warnings.length, 2);
  assert.match(warnings[0], /exception/);
  assert.match(warnings[1], /timeout/);
});

test("suggestFocus leads with health, then names the worst matchup", () => {
  const focus = suggestFocus(makeBot(), opponents);
  assert.match(focus[0], /exception/);
  assert.match(focus[focus.length - 1], /nemesis/);
});

test("a clean, winning bot gets the iterate suggestion", () => {
  const bot = makeBot({
    versions: [
      {
        label: "v9",
        active: true,
        smoke_ok: true,
        wins: 45,
        losses: 3,
        draws: 2,
        games: 50,
        health: { timeouts: 0, exceptions: 0, idle_ticks: 0 },
      },
    ],
    theaters: {
      armor: {
        ladder: "public",
        rank: 3,
        of: 500,
        rating: 1900,
        rd: 40,
        score: 1820,
        wins: 45,
        losses: 3,
        draws: 2,
        sets: 50,
        version: "v9",
      },
    },
  });
  const focus = suggestFocus(bot, [{ bot: "peer", house: false, agent: null, wins: 3, losses: 2, draws: 0, games: 5, won: 60 }]);
  assert.equal(focus.length, 1);
  assert.match(focus[0], /No obvious weakness/);
});
