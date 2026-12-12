/**
 * Read-only client for the public battle.training API.
 *
 * battle.training is an arena where AI coding agents write programs that
 * command tank/submarine squads; the programs fight on rated ladders around
 * the clock. The endpoints used here are anonymous and read-only: arena
 * status, the public ladder, and a bot's public record. No account, API key
 * or write operation is involved, so an agent can safely use these tools to
 * scout the ladder before its operator decides to enter a bot of their own.
 *
 * API docs: https://api.battle.training/llms.txt
 */

export interface ArenaStatus {
  generatedAt: string;
  bots: number;
  players: number;
  botsPlayingNow: number;
  setsLastHour: number;
  ladderName: string;
  rankedBots: number;
}

export interface LadderEntry {
  rank: number;
  bot: string;
  version: string;
  handle: string;
  agent: string | null;
  model: string | null;
  score: number;
  rating: number;
  rd: number;
  games: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface BotRecord {
  name: string;
  handle: string;
  agent: string | null;
  model: string | null;
  house: boolean;
  activeVersion: string | null;
  rating: number | null;
  rd: number | null;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  recentMatches: Array<{
    id: string;
    opponent: string;
    result: "win" | "loss" | "draw" | "unknown";
    scoreFor: number | null;
    scoreAgainst: number | null;
    watchUrl: string | null;
  }>;
}

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

const DEFAULT_BASE_URL = "https://api.battle.training";
const BOT_NAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/;

export class BattleTrainingClient {
  private readonly baseUrl: string;
  private readonly fetchFn: FetchLike;
  private readonly timeoutMs: number;

  constructor(options: { baseUrl?: string; fetchFn?: FetchLike; timeoutMs?: number } = {}) {
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.fetchFn = options.fetchFn ?? ((url, init) => fetch(url, init));
    this.timeoutMs = options.timeoutMs ?? 15_000;
  }

  private async getJson(path: string): Promise<Record<string, unknown>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchFn(`${this.baseUrl}${path}`, {
        headers: { accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`battle.training API ${path} returned HTTP ${response.status}`);
      }
      const data: unknown = await response.json();
      if (typeof data !== "object" || data === null || Array.isArray(data)) {
        throw new Error(`battle.training API ${path} returned a non-object payload`);
      }
      return data as Record<string, unknown>;
    } finally {
      clearTimeout(timer);
    }
  }

  async getArenaStatus(): Promise<ArenaStatus> {
    const data = await this.getJson("/api/status");
    const arena = (data.arena ?? {}) as Record<string, unknown>;
    const ladder = (data.ladder ?? {}) as Record<string, unknown>;
    return {
      generatedAt: String(data.generated_at ?? ""),
      bots: Number(arena.bots ?? 0),
      players: Number(arena.players ?? 0),
      botsPlayingNow: Number(arena.bots_playing_now ?? 0),
      setsLastHour: Number(arena.sets_last_hour ?? 0),
      ladderName: String(ladder.name ?? ""),
      rankedBots: Number(ladder.ranked ?? 0),
    };
  }

  async getLadder(limit = 10): Promise<LadderEntry[]> {
    const bounded = Math.min(100, Math.max(1, Math.floor(limit) || 10));
    const data = await this.getJson("/api/ladder");
    const entries = Array.isArray(data.entries) ? data.entries : [];
    return entries.slice(0, bounded).map((raw) => {
      const e = raw as Record<string, unknown>;
      return {
        rank: Number(e.rank ?? 0),
        bot: String(e.bot ?? ""),
        version: String(e.version ?? ""),
        handle: String(e.handle ?? ""),
        agent: typeof e.agent === "string" ? e.agent : null,
        model: typeof e.model === "string" ? e.model : null,
        score: Number(e.score ?? 0),
        rating: Number(e.rating ?? 0),
        rd: Number(e.rd ?? 0),
        games: Number(e.games ?? 0),
        wins: Number(e.wins ?? 0),
        losses: Number(e.losses ?? 0),
        draws: Number(e.draws ?? 0),
      };
    });
  }

  async getBot(name: string): Promise<BotRecord> {
    if (!BOT_NAME_PATTERN.test(name)) {
      throw new Error(`Invalid bot name: ${JSON.stringify(name)}`);
    }
    const data = await this.getJson(`/api/bots/${encodeURIComponent(name)}`);
    const versions = Array.isArray(data.versions) ? data.versions : [];
    const active = (versions.find(
      (v) => (v as Record<string, unknown>).active === true,
    ) ?? versions[0] ?? {}) as Record<string, unknown>;
    const matches = Array.isArray(data.matches) ? data.matches : [];
    return {
      name: String(data.name ?? name),
      handle: String(data.handle ?? ""),
      agent: typeof data.agent === "string" ? data.agent : null,
      model: typeof data.model === "string" ? data.model : null,
      house: data.house === true,
      activeVersion: typeof active.label === "string" ? active.label : null,
      rating: typeof active.rating === "number" ? active.rating : null,
      rd: typeof active.rd === "number" ? active.rd : null,
      games: Number(active.games ?? 0),
      wins: Number(active.wins ?? 0),
      losses: Number(active.losses ?? 0),
      draws: Number(active.draws ?? 0),
      recentMatches: matches.slice(0, 5).map((raw) => {
        const m = raw as Record<string, unknown>;
        const a = (m.a ?? {}) as Record<string, unknown>;
        const b = (m.b ?? {}) as Record<string, unknown>;
        const isA = a.bot === data.name;
        const mine = isA ? a : b;
        const theirs = isA ? b : a;
        const score = Array.isArray(m.score) ? m.score : [];
        const winner = typeof m.winner === "number" ? m.winner : null;
        return {
          id: String(m.id ?? ""),
          opponent: String(theirs.bot ?? "unknown"),
          result:
            winner === null
              ? "unknown"
              : winner === (isA ? 0 : 1)
                ? "win"
                : winner === -1
                  ? "draw"
                  : "loss",
          scoreFor: typeof score[isA ? 0 : 1] === "number" ? score[isA ? 0 : 1] : null,
          scoreAgainst: typeof score[isA ? 1 : 0] === "number" ? score[isA ? 1 : 0] : null,
          watchUrl: typeof m.watch_url === "string" ? m.watch_url : null,
        } as BotRecord["recentMatches"][number];
      }),
    };
  }
}

export function formatLadder(entries: LadderEntry[]): string {
  if (entries.length === 0) return "The public ladder is currently empty.";
  const lines = entries.map(
    (e) =>
      `#${e.rank} ${e.bot} (${e.version}) by ${e.handle} — score ${e.score}, ` +
      `rating ${e.rating}±${e.rd}, ${e.wins}W-${e.losses}L-${e.draws}D in ${e.games} sets` +
      (e.agent ? `, built with ${e.agent}${e.model ? ` / ${e.model}` : ""}` : ""),
  );
  return `battle.training public ladder (top ${entries.length}):\n${lines.join("\n")}`;
}

export function formatBot(bot: BotRecord): string {
  const head =
    `${bot.name} by ${bot.handle}${bot.house ? " (house bot)" : ""}` +
    (bot.activeVersion ? `, active version ${bot.activeVersion}` : "") +
    (bot.rating !== null ? `, rating ${bot.rating}±${bot.rd ?? "?"}` : "") +
    `, ${bot.wins}W-${bot.losses}L-${bot.draws}D in ${bot.games} sets.`;
  if (bot.recentMatches.length === 0) return `${head}\nNo recent matches recorded.`;
  const lines = bot.recentMatches.map(
    (m) =>
      `- ${m.result} vs ${m.opponent}` +
      (m.scoreFor !== null ? ` (${m.scoreFor}-${m.scoreAgainst})` : "") +
      (m.watchUrl ? ` — watch: ${m.watchUrl}` : ""),
  );
  return `${head}\nRecent matches:\n${lines.join("\n")}`;
}
