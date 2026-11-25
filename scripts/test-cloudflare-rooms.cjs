// Run against Wrangler's local test environment and Firebase Auth emulator only.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdtempSync, rmSync } = require("node:fs");
const path = require("node:path");
const out = mkdtempSync(path.join(require("node:os").tmpdir(), "502-rooms-"));
const base = "http://127.0.0.1:8788";
async function signup() {
  const r = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=local",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnSecureToken: true }),
    },
  );
  const d = await r.json();
  assert.ok(d.idToken);
  return { id: d.localId, token: d.idToken };
}
async function request(route, user, data) {
  const r = await fetch(base + route, {
    method: data === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      ...(user ? { Authorization: `Bearer ${user.token}` } : {}),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  return { status: r.status, data: await r.json() };
}
const ok = async (route, user, data) => {
  const r = await request(route, user, data);
  assert.equal(r.status, 200, JSON.stringify(r));
  return r.data;
};
async function run() {
  execFileSync(process.execPath, [
    require.resolve("typescript/bin/tsc"),
    "src/game/botAI.ts",
    "--ignoreConfig",
    "--outDir",
    out,
    "--module",
    "commonjs",
    "--target",
    "ES2022",
    "--skipLibCheck",
    "--ignoreDeprecations",
    "6.0",
  ]);
  const { decideBotMove } = require(path.join(out, "game/botAI"));
  const a = await signup(),
    b = await signup(),
    stranger = await signup();
  assert.equal(
    (await request("/rooms", null, { name: "No auth" })).status,
    401,
  );
  assert.equal(
    (await request("/rooms", { token: "invalid" }, { name: "Invalid" })).status,
    401,
  );
  const { code } = await ok("/rooms", a, { name: "Host" });
  const p = `/rooms/${code}`;
  await ok(p + "/join", b, { name: "Friend" });
  await ok(p + "/join", b, { name: "Duplicate" });
  assert.equal((await ok(p, a)).members.length, 2);
  assert.equal((await request(p, stranger)).status, 403);
  assert.equal((await request(p + "/start", b, {})).status, 403);
  assert.equal((await request(p + "/start", a, {})).status, 409);
  await ok(p + "/ready", b, { ready: true });
  const { ticket } = await ok(p + "/ticket", a, {});
  const messages = [];
  const ws = new WebSocket(
    `${base.replace("http", "ws")}${p}/socket?ticket=${ticket}`,
  );
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(Error("WS snapshot timeout")), 5000);
    ws.addEventListener("message", (e) => {
      if (e.data === "pong") return;
      messages.push(JSON.parse(e.data));
      clearTimeout(t);
      resolve();
    });
    ws.addEventListener("error", reject, { once: true });
  });
  await ok(p + "/start", a, {});
  let own = await ok(p, a);
  let other = await ok(p, b);
  assert.ok(own.state.players[0].hand.every((c) => !c.id.startsWith("hidden")));
  assert.ok(own.state.players[1].hand.every((c) => c.id.startsWith("hidden")));
  assert.ok(
    other.state.players[0].hand.every((c) => c.id.startsWith("hidden")),
  );
  assert.ok(own.state.deck.every((c) => c.id.startsWith("deck_")));
  assert.equal(
    (await request(p + "/join", stranger, { name: "Late" })).status,
    409,
  );
  const v = own.version;
  const current =
    own.state.players[own.state.currentPlayerIndex].id === a.id ? a : b;
  const simultaneous = await Promise.all([
    request(p + "/action", current, { version: v, action: { type: "draw" } }),
    request(p + "/action", current, { version: v, action: { type: "draw" } }),
  ]);
  assert.deepEqual(simultaneous.map((r) => r.status).sort(), [200, 409]);
  console.log(
    "✓ Authentication, readiness, private hands, live WebSocket updates, version conflicts",
  );
  let turns = 0;
  while (turns++ < 12000) {
    own = await ok(p, a);
    if (own.state.status === "game_over") break;
    if (own.state.status === "round_over") {
      await ok(p + "/action", a, {
        version: own.version,
        action: { type: "next" },
      });
      const eligible = own.state.players.filter((player) => !player.eliminated);
      const fewest = Math.min(...eligible.map((player) => player.roundPenalty));
      const nextRound = await ok(p, a);
      assert.ok(
        eligible.some(
          (player) =>
            player.id ===
              nextRound.state.players[nextRound.state.currentPlayerIndex].id &&
            player.roundPenalty === fewest,
        ),
      );
      continue;
    }
    const player =
      own.state.players[own.state.currentPlayerIndex].id === a.id ? a : b;
    const view = player === a ? own : await ok(p, b);
    const action = decideBotMove(view.state);
    await ok(p + "/action", player, { version: view.version, action });
  }
  assert.equal(own.state.status, "game_over");
  const historyA = await ok("/history", a),
    historyB = await ok("/history", b);
  assert.equal(historyA.length, 1);
  assert.equal(historyB.length, 1);
  assert.equal(historyA[0].id, own.state.id);
  assert.equal(historyA[0].players.filter((p) => p.isYou).length, 1);
  assert.notEqual(
    historyA[0].players.find((p) => p.isYou).name,
    historyB[0].players.find((p) => p.isYou).name,
  );
  assert.equal((await ok("/history", stranger)).length, 0);
  const first = own.state.id;
  await ok(p + "/action", a, {
    version: own.version,
    action: { type: "restart" },
  });
  own = await ok(p, a);
  assert.notEqual(own.state.id, first);
  assert.ok(own.state.players.every((p) => p.totalScore === 0));
  await ok(p + "/leave", a, {});
  other = await ok(p, b);
  assert.equal(other.hostId, b.id);
  assert.equal(other.state.status, "game_over");
  assert.equal((await request(p, a)).status, 403);
  assert.equal((await ok("/history", a)).length, 2);
  await new Promise((r) => setTimeout(r, 100));
  assert.ok(messages.some((m) => m.state?.status === "playing"));
  ws.close();
  await ok(p + "/leave", b, {});
  console.log(
    `✓ Completed match (${turns} turns), personal history, rematch, host transfer, forfeit and closure`,
  );
  // Capacity, reconnect ticket, and lobby departures are independent of the played match.
  const c = await ok("/rooms", stranger, { name: "Capacity" });
  const q = `/rooms/${c.code}`;
  const players = [];
  for (let i = 0; i < 5; i++) {
    const u = await signup();
    players.push(u);
    await ok(q + "/join", u, { name: `Guest ${i}` });
  }
  const extra = await signup();
  assert.equal(
    (await request(q + "/join", extra, { name: "Overflow" })).status,
    409,
  );
  await ok(q + "/leave", stranger, {});
  assert.equal((await ok(q, players[0])).hostId, players[0].id);
  for (const u of players) await ok(q + "/leave", u, {});
  console.log("✓ Six-seat capacity and lobby host transfer");
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => rmSync(out, { recursive: true, force: true }));
