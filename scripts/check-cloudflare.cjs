// Live deployment smoke test. Uses two new diagnostic identities, never the player's history.
const fs = require("node:fs");
const assert = require("node:assert/strict");
for (const line of fs.readFileSync(".env", "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, "");
}
const { initializeApp, deleteApp } = require("firebase/app");
const { getAuth, signInAnonymously } = require("firebase/auth");
const { getFirestore, setDoc, getDoc, doc } = require("firebase/firestore");
const base = process.env.EXPO_PUBLIC_ROOM_SERVER_URL;
const apps = [];
async function user(name) {
  const app = initializeApp(
    {
      apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
      projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
      appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    },
    `room-check-${name}-${Date.now()}`,
  );
  apps.push(app);
  const { user } = await signInAnonymously(getAuth(app));
  return { app, id: user.uid, token: await user.getIdToken() };
}
async function call(path, u, data) {
  const r = await fetch(base + path, {
    method: data === undefined ? "GET" : "POST",
    headers: {
      "content-type": "application/json",
      ...(u ? { Authorization: `Bearer ${u.token}` } : {}),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const value = await r.json();
  assert.equal(r.status, 200, JSON.stringify(value));
  return value;
}
async function run() {
  assert.match(base, /^https:\/\/fiveohtwo-rooms\..+\.workers\.dev$/);
  await call("/health");
  const a = await user("a"),
    b = await user("b");
  const { code } = await call("/rooms", a, { name: "Deployment check A" });
  const p = `/rooms/${code}`;
  await call(p + "/join", b, { name: "Deployment check B" });
  await call(p + "/ready", b, { ready: true });
  const { ticket } = await call(p + "/ticket", a, {});
  const ws = new WebSocket(
    `${base.replace("https", "wss")}${p}/socket?ticket=${ticket}`,
  );
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(Error("Live socket timed out")), 15000);
    ws.addEventListener(
      "message",
      (e) => {
        const v = JSON.parse(e.data);
        assert.equal(v.code, code);
        clearTimeout(t);
        resolve();
      },
      { once: true },
    );
    ws.addEventListener("error", reject, { once: true });
  });
  await call(p + "/start", a, {});
  const state = await call(p, a);
  assert.ok(
    state.state.players[1].hand.every((c) => c.id.startsWith("hidden_")),
  );
  await call(p + "/action", a, {
    version: state.version,
    action: { type: "draw" },
  });
  await call(p + "/leave", b, {});
  const records = await call("/history", a);
  assert.equal(records.length, 1);
  const ref = doc(getFirestore(a.app), "users", a.id, "matches", records[0].id);
  await setDoc(ref, { ...records[0], synced: true });
  assert.equal((await getDoc(ref)).data().id, records[0].id);
  await call(p + "/leave", a, {});
  ws.close();
  console.log(
    "PASS: Deployed HTTPS service, real Firebase JWT validation, two-player rooms, private hands, live WebSocket, authoritative move, forfeit, personal receipt and Firestore save/read-back.",
  );
}
run()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    for (const app of apps) await deleteApp(app);
  });
