import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { BattleTrainingClient, BattleTrainingError } from "./client";

let server: Server;
let baseUrl: string;
let lastAuth: string | undefined;
let lastBody: string | undefined;

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => resolve(data));
  });
}

before(async () => {
  server = createServer(async (req, res) => {
    lastAuth = req.headers.authorization;
    if (req.url === "/api/ladder") {
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          updated_at: 1,
          entries: [
            {
              rank: 1,
              bot: "ace",
              version: "v1",
              agent: "claude-code",
              model: null,
              house: false,
              rating: 2000,
              rd: 60,
              score: 1880,
              games: 10,
              wins: 8,
              losses: 1,
              draws: 1,
            },
          ],
        }),
      );
      return;
    }
    if (req.url === "/api/bots/ace/versions" && req.method === "POST") {
      lastBody = await readBody(req);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: true, label: "v2", smoke_ok: true }));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ error: "no such bot" }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test("getLadder parses entries without a key", async () => {
  const client = new BattleTrainingClient({ baseUrl });
  const ladder = await client.getLadder();
  assert.equal(ladder.entries.length, 1);
  assert.equal(ladder.entries[0].bot, "ace");
  assert.equal(ladder.entries[0].rating, 2000);
  assert.equal(lastAuth, undefined);
});

test("uploadVersion posts JSON with the account key", async () => {
  const client = new BattleTrainingClient({ baseUrl, apiKey: "secret-key" });
  const result = await client.uploadVersion("ace", "v2", "globalThis.controller = {};");
  assert.equal(result.smoke_ok, true);
  assert.equal(lastAuth, "Bearer secret-key");
  const sent = JSON.parse(lastBody ?? "{}") as { label?: string; source?: string };
  assert.equal(sent.label, "v2");
  assert.match(sent.source ?? "", /controller/);
});

test("uploadVersion refuses to run without a key", async () => {
  const client = new BattleTrainingClient({ baseUrl });
  await assert.rejects(() => client.uploadVersion("ace", "v2", "x"), /needs an account key/);
});

test("HTTP errors surface as BattleTrainingError with the status", async () => {
  const client = new BattleTrainingClient({ baseUrl });
  await assert.rejects(
    () => client.getBot("missing"),
    (error: unknown) => error instanceof BattleTrainingError && error.status === 404,
  );
});
