import assert from "node:assert/strict";
import { test } from "node:test";
import { BattleTrainingClient, formatBot, formatLadder } from "./battle-client.ts";

function stubFetch(payloads: Record<string, unknown>) {
  return async (url: string) => {
    const path = new URL(url).pathname;
    if (!(path in payloads)) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify(payloads[path]), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
}

test("getArenaStatus maps the public status payload", async () => {
  const client = new BattleTrainingClient({
    fetchFn: stubFetch({
      "/api/status": {
        generated_at: "2026-12-12T09:22:42.029Z",
        arena: { bots: 1057, players: 902, bots_playing_now: 82, sets_last_hour: 564 },
        ladder: { name: "Public ladder (Armor, Season 3)", ranked: 500 },
      },
    }),
  });
  const s = await client.getArenaStatus();
  assert.equal(s.bots, 1057);
  assert.equal(s.setsLastHour, 564);
  assert.equal(s.rankedBots, 500);
});

test("getLadder bounds the limit and formats entries", async () => {
  const entry = {
    rank: 1, bot: "hiii", version: "hiii-2255", handle: "hii", agent: null,
    model: null, score: 2080, rating: 2173, rd: 46, games: 60,
    wins: 26, losses: 7, draws: 27,
  };
  const client = new BattleTrainingClient({
    fetchFn: stubFetch({ "/api/ladder": { entries: [entry, entry, entry] } }),
  });
  const top = await client.getLadder(2);
  assert.equal(top.length, 2);
  assert.match(formatLadder(top), /#1 hiii \(hiii-2255\) by hii — score 2080/);
});

test("getBot picks the active version and orients match results", async () => {
  const client = new BattleTrainingClient({
    fetchFn: stubFetch({
      "/api/bots/house-starter": {
        name: "house-starter", handle: "house", agent: "starter", model: null,
        house: true,
        versions: [
          { label: "starter-3", active: true, rating: 880, rd: 25, games: 285, wins: 89, losses: 92, draws: 104 },
          { label: "starter-2", active: false, rating: 700, rd: 25, games: 10, wins: 1, losses: 9, draws: 0 },
        ],
        matches: [{
          id: "m_1", winner: 1, score: [100, 250],
          a: { bot: "rival" }, b: { bot: "house-starter" },
          watch_url: "https://battle.training/watch?match=m_1",
        }],
      },
    }),
  });
  const bot = await client.getBot("house-starter");
  assert.equal(bot.activeVersion, "starter-3");
  assert.equal(bot.rating, 880);
  assert.equal(bot.recentMatches[0].result, "win");
  assert.equal(bot.recentMatches[0].scoreFor, 250);
  assert.match(formatBot(bot), /house-starter by house \(house bot\)/);
});

test("getBot rejects names that could escape the API path", async () => {
  const client = new BattleTrainingClient({ fetchFn: stubFetch({}) });
  await assert.rejects(() => client.getBot("../status"), /Invalid bot name/);
});

test("live API smoke (opt-in via BATTLE_LIVE=1)", { skip: !process.env.BATTLE_LIVE }, async () => {
  const client = new BattleTrainingClient();
  const status = await client.getArenaStatus();
  assert.ok(status.bots > 0);
  const ladder = await client.getLadder(3);
  assert.equal(ladder.length, 3);
  const house = await client.getBot("house-starter");
  assert.equal(house.house, true);
});
