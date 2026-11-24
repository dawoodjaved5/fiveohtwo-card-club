// Disposable Firebase emulator integration test. Never points at a production project.
const assert = require("node:assert/strict");
if (
  !process.env.FIRESTORE_EMULATOR_HOST ||
  !process.env.FIREBASE_AUTH_EMULATOR_HOST
)
  throw Error("Run with npm run test:rooms; emulators are required.");
const serverRequire = require("node:module").createRequire(
  require("node:path").resolve("functions/package.json"),
);
const { initializeApp } = serverRequire("firebase-admin/app");
const { getFirestore } = serverRequire("firebase-admin/firestore");
const { decideBotMove } = require("../functions/lib/src/game/botAI");
initializeApp({ projectId: "demo-fiveohtwo" });
const db = getFirestore();
const project = "demo-fiveohtwo";
const base = `http://127.0.0.1:5001/${project}/us-central1`;
async function signup() {
  const r = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`,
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
async function call(name, data, user) {
  const r = await fetch(`${base}/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(user ? { Authorization: `Bearer ${user.token}` } : {}),
    },
    body: JSON.stringify({ data }),
  });
  const d = await r.json();
  return { status: r.status, ...d };
}
async function view(code, user, path) {
  const r = await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${project}/databases/(default)/documents/${path || `users/${user.id}/rooms/${code}`}`,
    { headers: { Authorization: `Bearer ${user.token}` } },
  );
  return { status: r.status, data: await r.json() };
}
async function run() {
  const a = await signup(),
    b = await signup(),
    outsider = await signup();
  assert.equal((await call("createRoom", { name: "No Auth" })).status, 401);
  const created = await call("createRoom", { name: "Host" }, a);
  assert.equal(created.status, 200);
  const code = created.result.code;
  assert.match(code, /^[A-Z]{6}$/);
  assert.equal(
    (await call("joinRoom", { code, name: "Friend" }, b)).status,
    200,
  );
  assert.equal(
    (await call("joinRoom", { code, name: "Friend" }, b)).status,
    200,
  );
  let room = (await db.doc(`rooms/${code}`).get()).data();
  assert.equal(room.members.length, 2);
  assert.equal((await call("startRoom", { code }, b)).status, 403);
  assert.equal((await call("startRoom", { code }, a)).status, 400);
  assert.equal(
    (await call("setRoomReady", { code, ready: true }, b)).status,
    200,
  );
  assert.equal((await call("startRoom", { code }, a)).status, 200);
  assert.equal(
    (await call("joinRoom", { code, name: "Late" }, outsider)).status,
    400,
  );
  assert.equal((await view(code, outsider, `rooms/${code}`)).status, 403);
  assert.equal(
    (await view(code, outsider, `users/${a.id}/rooms/${code}`)).status,
    403,
  );
  assert.equal((await view(code, a)).status, 200);
  room = (await db.doc(`rooms/${code}`).get()).data();
  const own = (await db.doc(`users/${a.id}/rooms/${code}`).get()).data();
  assert.deepEqual(own.state.players[0].hand, room.state.players[0].hand);
  assert.ok(own.state.players[1].hand.every((c) => c.id.startsWith("hidden_")));
  assert.ok(own.state.deck.every((c) => c.id.startsWith("deck_")));
  assert.equal(
    (
      await call(
        "roomAction",
        { code, version: room.version, action: { type: "draw" } },
        b,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await call(
        "roomAction",
        {
          code,
          version: room.version,
          action: { type: "play", cardId: "invented" },
        },
        a,
      )
    ).status,
    400,
  );
  const attempts = await Promise.all([
    call(
      "roomAction",
      { code, version: room.version, action: { type: "draw" } },
      a,
    ),
    call(
      "roomAction",
      { code, version: room.version, action: { type: "draw" } },
      a,
    ),
  ]);
  assert.equal(attempts.filter((r) => r.status === 200).length, 1);
  assert.equal(attempts.filter((r) => r.error?.status === "ABORTED").length, 1);
  console.log(
    "✓ Authentication, room lifecycle, host permissions, hidden hands and concurrency",
  );
  // Near-threshold fixture accelerates a genuine match finish; only the emulator is touched.
  room = (await db.doc(`rooms/${code}`).get()).data();
  room.state.players = room.state.players.map((p) => ({
    ...p,
    totalScore: 490,
  }));
  await db.doc(`rooms/${code}`).set(room);
  for (let n = 0; n < 300; n++) {
    room = (await db.doc(`rooms/${code}`).get()).data();
    if (room.state.status === "game_over") break;
    const player = room.state.players[room.state.currentPlayerIndex];
    const user = player.id === a.id ? a : b;
    const action =
      room.state.status === "round_over"
        ? { type: "next" }
        : decideBotMove(room.state);
    const result = await call(
      "roomAction",
      { code, version: room.version, action },
      action.type === "next" ? a : user,
    );
    assert.equal(result.status, 200, JSON.stringify(result));
  }
  room = (await db.doc(`rooms/${code}`).get()).data();
  assert.equal(room.state.status, "game_over");
  assert.ok(
    (await db.doc(`users/${a.id}/matches/${room.state.id}`).get()).exists,
  );
  assert.ok(
    (await db.doc(`users/${b.id}/matches/${room.state.id}`).get()).exists,
  );
  console.log(
    "✓ Server-validated gameplay, round transitions and both users’ cloud history",
  );
  assert.equal(
    (
      await call(
        "roomAction",
        { code, version: room.version, action: { type: "restart" } },
        b,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await call(
        "roomAction",
        { code, version: room.version, action: { type: "restart" } },
        a,
      )
    ).status,
    200,
  );
  const rematched = (await db.doc(`rooms/${code}`).get()).data();
  assert.equal(rematched.state.roundNumber, 1);
  assert.ok(rematched.state.players.every((p) => p.totalScore === 0));
  assert.notEqual(rematched.state.id, room.state.id);
  assert.equal((await call("leaveRoom", { code }, a)).status, 200);
  const transferred = (await db.doc(`rooms/${code}`).get()).data();
  assert.equal(transferred.hostId, b.id);
  assert.equal(transferred.closed, false);
  console.log("✓ Readiness, host-only rematch and host transfer");
  const second = (await call("createRoom", { name: "Host" }, a)).result.code;
  await call("joinRoom", { code: second, name: "Friend" }, b);
  await call("setRoomReady", { code: second, ready: true }, b);
  await call("startRoom", { code: second }, a);
  assert.equal((await call("leaveRoom", { code: second }, b)).status, 200);
  const left = (await db.doc(`rooms/${second}`).get()).data();
  assert.equal(left.state.status, "game_over");
  assert.equal(left.state.winner.id, a.id);
  await call("leaveRoom", { code: second }, a);
  assert.equal((await db.doc(`rooms/${second}`).get()).data().closed, true);
  console.log("✓ Forfeit and host closure");
}
run()
  .then(() => {
    console.log("Room integration checks passed.");
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
