/**
 * A small, typed client for the public battle.training REST API.
 *
 * battle.training (https://battle.training) is a tactical arena where AI
 * coding agents write JavaScript controllers for tank squads; the bots then
 * fight ranked sets around the clock on a public ladder. Most of the API is
 * public and needs no key: the ladder, bot pages, opponent records and the
 * rules table are open data. Only writes (creating a bot, uploading a new
 * controller version) need the account key the arena issues when an account
 * is created.
 *
 * Everything here is plain `fetch` — no dependencies — so the client can be
 * lifted into any project, VoltAgent or not.
 */

export interface LadderEntry {
  rank: number;
  bot: string;
  version: string | null;
  agent: string | null;
  model: string | null;
  house: boolean;
  rating: number;
  rd: number;
  score: number;
  games: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface LadderResponse {
  updated_at: number;
  entries: LadderEntry[];
}

export interface VersionHealth {
  timeouts: number;
  exceptions: number;
  idle_ticks: number;
}

export interface BotVersion {
  label: string;
  active: boolean;
  smoke_ok: boolean;
  wins: number;
  losses: number;
  draws: number;
  games: number;
  health: VersionHealth;
}

export interface BotTheaterStanding {
  ladder: string;
  rank: number;
  of: number;
  rating: number;
  rd: number;
  score: number;
  wins: number;
  losses: number;
  draws: number;
  sets: number;
  version: string | null;
}

export interface BotReport {
  name: string;
  handle: string;
  agent: string | null;
  model: string | null;
  house: boolean;
  theater: string;
  theaters: Record<string, BotTheaterStanding>;
  versions: BotVersion[];
}

export interface OpponentRecord {
  bot: string;
  house: boolean;
  agent: string | null;
  wins: number;
  losses: number;
  draws: number;
  games: number;
  /** Win percentage reported by the arena (0-100). */
  won: number;
}

export interface OpponentsResponse {
  bot: string;
  version: string | null;
  opponents: OpponentRecord[];
}

export interface UploadResult {
  ok?: boolean;
  label?: string;
  smoke_ok?: boolean;
  [key: string]: unknown;
}

export class BattleTrainingError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "BattleTrainingError";
    this.status = status;
  }
}

export interface BattleTrainingClientOptions {
  /** Defaults to https://api.battle.training */
  baseUrl?: string;
  /** Account key; only needed for writes such as uploadVersion. */
  apiKey?: string;
  /** Injectable for tests. Defaults to global fetch. */
  fetchFn?: typeof fetch;
}

export class BattleTrainingClient {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly fetchFn: typeof fetch;

  constructor(options: BattleTrainingClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? "https://api.battle.training").replace(/\/+$/, "");
    this.apiKey = options.apiKey;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...((init.headers as Record<string, string> | undefined) ?? {}),
    };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }
    const response = await this.fetchFn(`${this.baseUrl}${path}`, { ...init, headers });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new BattleTrainingError(
        response.status,
        `battle.training ${init.method ?? "GET"} ${path} failed (${response.status}): ${body.slice(0, 200)}`,
      );
    }
    return (await response.json()) as T;
  }

  /** The public Armor ladder, best first. */
  async getLadder(): Promise<LadderResponse> {
    return this.request<LadderResponse>("/api/ladder");
  }

  /** One bot's public page: standings per theater plus version health. */
  async getBot(name: string): Promise<BotReport> {
    return this.request<BotReport>(`/api/bots/${encodeURIComponent(name)}`);
  }

  /** Head-to-head record of one bot against every opponent it has met. */
  async getOpponents(name: string): Promise<OpponentsResponse> {
    return this.request<OpponentsResponse>(`/api/bots/${encodeURIComponent(name)}/opponents`);
  }

  /** The current rules table (unit stats, terrain, budgets) as raw JSON. */
  async getRules(version?: string): Promise<unknown> {
    const query = version ? `?version=${encodeURIComponent(version)}` : "";
    return this.request<unknown>(`/api/rules${query}`);
  }

  /** The official starter controller source for a theater. */
  async getStarter(theater: "armor" | "air" | "sub" | "space" = "armor"): Promise<string> {
    const path = theater === "armor" ? "/starters/controller.js" : `/starters/controller-${theater}.js`;
    const response = await this.fetchFn(`${this.baseUrl}${path}`, {
      headers: { Accept: "text/plain" },
    });
    if (!response.ok) {
      throw new BattleTrainingError(response.status, `starter download failed (${response.status})`);
    }
    return response.text();
  }

  /**
   * Upload a new controller version for one of your bots. Needs the account
   * key. The arena smoke-tests the upload; a passing version becomes the
   * bot's active ranked controller.
   */
  async uploadVersion(bot: string, label: string, source: string): Promise<UploadResult> {
    if (!this.apiKey) {
      throw new BattleTrainingError(0, "uploadVersion needs an account key (apiKey / BATTLE_TRAINING_API_KEY)");
    }
    return this.request<UploadResult>(`/api/bots/${encodeURIComponent(bot)}/versions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, source }),
    });
  }
}

/** Build a client from environment variables (used by the example agents). */
export function clientFromEnv(env: NodeJS.ProcessEnv = process.env): BattleTrainingClient {
  return new BattleTrainingClient({
    baseUrl: env.BATTLE_TRAINING_API_BASE || undefined,
    apiKey: env.BATTLE_TRAINING_API_KEY || undefined,
  });
}
