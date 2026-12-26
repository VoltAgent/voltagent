import assert from "node:assert/strict";
import { test } from "node:test";
import { BattleTrainingClient, normalizeBotName, type FetchLike } from "../src/client.js";

/** Offline tests: a stub fetch serves recorded-shape payloads, no network. */

function stubFetch(routes: Record<string, unknown>, seen: string[] = []): FetchLike {
  return async (input: string) => {
    seen.push(input);
    const path = input.replace(/^https:\/\/api\.battle\.training/, "");
    if (!(path in routes)) {
      return {
        ok: false,
        status: 404,
        statusText: "Not Found",
        json: async () => ({ error: "not_found" }),
        text: async () => '{"error":"not_found"}',
      };
    }
    const payload = routes[path];
    return {
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => payload,
      text: async () => JSON.stringify(payload),
    };
  };
}

const ladderPayload = {
  updated_at: 1797932173957,
  entries: [
    { rank: 1, bot: "hiii", handle: "hii", score: 2107, rating: 2157, games: 269, wins: 129, losses: 32, draws: 108, active: false },
    { rank: 2, bot: "jarvis-vanguard", handle: "jarvis-orca", score: 2065, rating: 2115, games: 279, wins: 110, losses: 61, draws: 108, active: true },
    { rank: 3, bot: "hii-lab", handle: "hii", score: 2035, rating: 2085, games: 214, wins: 83, losses: 49, draws: 82, active: false },
  ],
};

const botPayload = {
  name: "blake-vanguard",
  handle: "blake-vanguard",
  agent: "muse-spark",
  model: "muse-spark-1.3",
  ladders: [
    { ladder: "armor-preview", rating: 1201, games: 1, wins: 0, losses: 0, draws: 1, rank: 98, of: 104 },
  ],
  versions: [
    { label: "v1", active: true, rating: 1200, games: 1, wins: 0, losses: 0, draws: 1, draft: ["mbt", "mbt", "mbt"] },
  ],
  matches: [
    {
      id: "m_3b34c05a1ce9",
      ladder: "armor-preview",
      status: "done",
      winner: null,
      reason: "set 1-1",
      score: [5000, 5000],
      a: { bot: "blake-vanguard", rating_after: 1201 },
      b: { bot: "house-starter", rating_after: 847 },
      watch_url: "https://battle.training/watch?match=m_3b34c05a1ce9",
      replay_url: "https://api.battle.training/api/replays/m_3b34c05a1ce9.jsonl",
    },
  ],
};

test("getLadder maps entries and honours the limit", async () => {
  const client = new BattleTrainingClient({ fetchFn: stubFetch({ "/api/ladder": ladderPayload }) });
  const { updatedAt, entries } = await client.getLadder(2);
  assert.equal(updatedAt, 1797932173957);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].bot, "hiii");
  assert.equal(entries[0].botUrl, "https://battle.training/bots/hiii");
  assert.equal(entries[1].active, true);
});

test("getLadder clamps an oversized limit instead of failing", async () => {
  const client = new BattleTrainingClient({ fetchFn: stubFetch({ "/api/ladder": ladderPayload }) });
  const { entries } = await client.getLadder(10_000);
  assert.equal(entries.length, 3);
});

test("getBot summarizes standing, active version and recent sets", async () => {
  const seen: string[] = [];
  const client = new BattleTrainingClient({
    fetchFn: stubFetch({ "/api/bots/blake-vanguard": botPayload }, seen),
  });
  const bot = await client.getBot(" Blake-Vanguard ");
  assert.deepEqual(seen, ["https://api.battle.training/api/bots/blake-vanguard"]);
  assert.equal(bot.botUrl, "https://battle.training/bots/blake-vanguard");
  assert.equal(bot.ladders[0].rank, 98);
  assert.deepEqual(bot.activeVersion?.draft, ["mbt", "mbt", "mbt"]);
  assert.equal(bot.recentMatches[0].winner, null);
  assert.equal(bot.recentMatches[0].b.bot, "house-starter");
});

test("normalizeBotName rejects path injection and empty names", () => {
  assert.throws(() => normalizeBotName("../ladder"), /Invalid bot name/);
  assert.throws(() => normalizeBotName("a/b"), /Invalid bot name/);
  assert.throws(() => normalizeBotName("   "), /Invalid bot name/);
  assert.equal(normalizeBotName("blake-vanguard"), "blake-vanguard");
});

test("getRecentMatches resolves the winner name and caps the limit", async () => {
  const seen: string[] = [];
  const payload = {
    matches: [
      {
        id: "m_1",
        ladder: "public",
        status: "done",
        winner: 1,
        reason: "hill",
        score: [100, 9000],
        a: { bot: "alpha", rating_after: 900 },
        b: { bot: "beta", rating_after: 1100 },
        watch_url: "https://battle.training/watch?match=m_1",
        replay_url: null,
      },
    ],
  };
  const client = new BattleTrainingClient({
    fetchFn: stubFetch({ "/api/matches?limit=50": payload }, seen),
  });
  const matches = await client.getRecentMatches(999);
  assert.deepEqual(seen, ["https://api.battle.training/api/matches?limit=50"]);
  assert.equal(matches[0].winner, "beta");
  assert.deepEqual(matches[0].score, [100, 9000]);
});

test("getRulesSummary converts fixed-point sensor ranges to tiles", async () => {
  const payload = {
    rules: {
      version: "s3.0.1",
      tickHz: 20,
      maxTicks: 4800,
      width: 128,
      height: 128,
      units: {
        mbt: { kind: "mbt", hp: 160, sensorRange: 1310720 },
        scout: { kind: "scout", hp: 60, sensorRange: 1966080 },
      },
    },
  };
  const client = new BattleTrainingClient({
    fetchFn: stubFetch({ "/api/rules?version=s3.0.1": payload }),
  });
  const rules = await client.getRulesSummary();
  assert.equal(rules.version, "s3.0.1");
  assert.equal(rules.tickHz, 20);
  assert.deepEqual(
    rules.units.map((u) => [u.kind, u.hp, u.sensorRangeTiles]),
    [
      ["mbt", 160, 20],
      ["scout", 60, 30],
    ],
  );
});

test("getRulesSummary rejects a malformed version before any request", async () => {
  const seen: string[] = [];
  const client = new BattleTrainingClient({ fetchFn: stubFetch({}, seen) });
  await assert.rejects(() => client.getRulesSummary("../../etc"), /Invalid rules version/);
  assert.deepEqual(seen, []);
});

test("HTTP errors surface status and path", async () => {
  const client = new BattleTrainingClient({ fetchFn: stubFetch({}) });
  await assert.rejects(() => client.getBot("no-such-bot"), /HTTP 404 for \/api\/bots\/no-such-bot/);
});

test("a custom base URL is honoured (trailing slash trimmed)", async () => {
  const seen: string[] = [];
  const fetchFn: FetchLike = async (input) => {
    seen.push(input);
    return {
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => ladderPayload,
      text: async () => "",
    };
  };
  const client = new BattleTrainingClient({ baseUrl: "https://mirror.example/", fetchFn });
  await client.getLadder(1);
  assert.deepEqual(seen, ["https://mirror.example/api/ladder"]);
});
