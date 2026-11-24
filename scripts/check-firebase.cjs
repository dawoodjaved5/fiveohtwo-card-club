const fs = require("node:fs");
for (const l of fs.readFileSync(".env", "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, "");
}
const { initializeApp } = require("firebase/app");
const { getAuth, signInAnonymously } = require("firebase/auth");
const {
  getFirestore,
  getDocs,
  collection,
  setDoc,
  getDoc,
  doc,
} = require("firebase/firestore");
const { getFunctions, httpsCallable } = require("firebase/functions");
const c = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
async function run() {
  const app = initializeApp(c, "verification-" + Date.now());
  const auth = getAuth(app);
  await signInAnonymously(auth);
  console.log("PASS: Anonymous authentication");
  await getDocs(
    collection(getFirestore(app), "users", auth.currentUser.uid, "matches"),
  );
  console.log("PASS: Own Firestore history read");
  try {
    await getDocs(
      collection(
        getFirestore(app),
        "users",
        "unrelated-verification-user",
        "matches",
      ),
    );
    throw Error("History privacy rules allow another user to read results.");
  } catch (e) {
    if (e.code !== "permission-denied") throw e;
    console.log("PASS: Other users’ history is private");
  }

  if (process.argv.includes("--write")) {
    const E = require("../functions/lib/src/game/gameEngine");
    const R = require("../functions/lib/src/game/rules");
    const B = require("../functions/lib/src/game/botAI");
    let state = E.initNewMatch(2, "Verification bot 1");
    state.players = state.players.map((p, i) => ({
      ...p,
      isBot: true,
      name: `Verification bot ${i + 1}`,
    }));
    for (let n = 0; state.status !== "game_over" && n < 20000; n++)
      state =
        state.status === "round_over"
          ? E.applyAction(state, 0, { type: "next" })
          : E.applyAction(
              state,
              state.currentPlayerIndex,
              B.decideBotMove(state),
            );
    if (state.status !== "game_over")
      throw Error("Verification match did not complete.");
    const standings = R.getPlayerStandings(state.players);
    const winner = standings[0];
    const result = {
      id: state.id,
      date: state.completedAt,
      roundsPlayed: state.roundNumber,
      winner: { name: winner.name, score: winner.totalScore },
      players: standings.map((p) => ({
        name: p.name,
        isBot: true,
        score: p.totalScore,
        rank: p.rank,
      })),
      synced: true,
    };
    const ref = doc(
      getFirestore(app),
      "users",
      auth.currentUser.uid,
      "matches",
      state.id,
    );
    await setDoc(ref, result);
    const saved = await getDoc(ref);
    if (!saved.exists() || saved.data().roundsPlayed !== state.roundNumber)
      throw Error("Readback failed.");
    console.log(
      "PASS: A completed bot match was written/read in an isolated verification account.",
    );
  }
  if (process.env.EXPO_PUBLIC_ENABLE_ONLINE_ROOMS !== "true") {
    console.log(
      "ROOM CHECK: skipped; online rooms are disabled pending deployment.",
    );
    await auth.signOut();
    return;
  }
  let code;
  try {
    const r = await httpsCallable(
      getFunctions(app),
      "createRoom",
    )({ name: "Connection check" });
    code = r.data.code;
    console.log("PASS: Room creation");
    await httpsCallable(getFunctions(app), "leaveRoom")({ code });
    console.log("PASS: Room closure");
  } catch (e) {
    console.log("ROOM CHECK:", e.code, e.message);
    process.exitCode = 1;
  } finally {
    await auth.signOut();
  }
}
run().catch((e) => {
  console.log("FAILED:", e.code, e.message);
  process.exitCode = 1;
});
