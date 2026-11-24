import { randomInt } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Transaction } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import {
  applyAction,
  getNextPlayerIndex,
  initNewMatch,
  startRound,
} from "../src/game/gameEngine";
import { getPlayerStandings, isMatchOver } from "../src/game/rules";
import { GameAction, GameState } from "../src/types/game";
initializeApp();
const db = getFirestore();
interface Member {
  id: string;
  name: string;
  ready: boolean;
}
interface Room {
  code: string;
  hostId: string;
  members: Member[];
  state: GameState | null;
  version: number;
  createdAt: number;
  closed: boolean;
}
const options = { maxInstances: 5 };
function user(request: { auth?: { uid: string } }) {
  if (!request.auth)
    throw new HttpsError("unauthenticated", "Sign in to play.");
  return request.auth.uid;
}
function roomCode(value: unknown) {
  if (typeof value !== "string" || !/^[A-Z]{6}$/.test(value))
    throw new HttpsError("invalid-argument", "Enter a six-letter room code.");
  return value;
}
function playerName(value: unknown) {
  if (typeof value !== "string" || !value.trim() || value.length > 18)
    throw new HttpsError(
      "invalid-argument",
      "Use a name between 1 and 18 characters.",
    );
  return value.trim();
}
function assertRoom(room: Room | undefined): asserts room is Room {
  if (!room || room.closed || Date.now() - room.createdAt > 24 * 60 * 60 * 1000)
    throw new HttpsError(
      "not-found",
      "This room has closed or expired. Create a new room.",
    );
}
// Each player receives only their own hand; opponents are represented by opaque card backs.
function publish(tx: Transaction, room: Room) {
  tx.set(db.doc(`rooms/${room.code}`), room);
  for (const member of room.members) {
    const state = room.state
      ? {
          ...room.state,
          deck: room.state.deck.map((_, i) => ({
            id: `deck_${i}`,
            rank: "3",
            suit: "clubs",
          })),
          players: room.state.players.map((p) => ({
            ...p,
            hand:
              p.id === member.id
                ? p.hand
                : p.hand.map((_, i) => ({
                    id: `hidden_${p.id}_${i}`,
                    rank: "3",
                    suit: "clubs",
                  })),
          })),
          winner: room.state.winner ? { ...room.state.winner, hand: [] } : null,
        }
      : null;
    tx.set(db.doc(`users/${member.id}/rooms/${room.code}`), { ...room, state });
  }
}
export const createRoom = onCall(options, async (request) => {
  const uid = user(request);
  const name = playerName(request.data?.name);
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = Array.from(
      { length: 6 },
      () => alphabet[randomInt(alphabet.length)],
    ).join("");
    const created = await db.runTransaction(async (tx) => {
      if ((await tx.get(db.doc(`rooms/${code}`))).exists) return false;
      const room: Room = {
        code,
        hostId: uid,
        members: [{ id: uid, name, ready: true }],
        state: null,
        version: 0,
        createdAt: Date.now(),
        closed: false,
      };
      publish(tx, room);
      return true;
    });
    if (created) return { code };
  }
  throw new HttpsError(
    "resource-exhausted",
    "Could not create a code. Try again.",
  );
});
export const joinRoom = onCall(options, async (request) => {
  const uid = user(request);
  const code = roomCode(request.data?.code);
  const name = playerName(request.data?.name);
  await db.runTransaction(async (tx) => {
    const room = (await tx.get(db.doc(`rooms/${code}`))).data() as
      Room | undefined;
    assertRoom(room);
    if (room.members.some((m) => m.id === uid)) return;
    if (room.state)
      throw new HttpsError(
        "failed-precondition",
        "The match has already started.",
      );
    if (room.members.length >= 6)
      throw new HttpsError("resource-exhausted", "The table is full.");
    room.members.push({ id: uid, name, ready: false });
    room.version++;
    publish(tx, room);
  });
  return { code };
});
export const setRoomReady = onCall(options, async (request) => {
  const uid = user(request);
  const code = roomCode(request.data?.code);
  if (typeof request.data?.ready !== "boolean")
    throw new HttpsError("invalid-argument", "Choose ready or not ready.");
  await db.runTransaction(async (tx) => {
    const room = (await tx.get(db.doc(`rooms/${code}`))).data() as
      Room | undefined;
    assertRoom(room);
    if (room.state)
      throw new HttpsError("failed-precondition", "The match already started.");
    const member = room.members.find((m) => m.id === uid);
    if (!member)
      throw new HttpsError("permission-denied", "Join this table first.");
    member.ready = request.data.ready;
    room.version++;
    publish(tx, room);
  });
  return { ok: true };
});
export const startRoom = onCall(options, async (request) => {
  const uid = user(request);
  const code = roomCode(request.data?.code);
  await db.runTransaction(async (tx) => {
    const room = (await tx.get(db.doc(`rooms/${code}`))).data() as
      Room | undefined;
    assertRoom(room);
    if (room.hostId !== uid)
      throw new HttpsError("permission-denied", "Only the host can start.");
    if (room.state || room.members.length < 2)
      throw new HttpsError(
        "failed-precondition",
        "Seat at least two players first.",
      );
    if (room.members.some((m) => !m.ready))
      throw new HttpsError(
        "failed-precondition",
        "Wait for every player to be ready.",
      );
    const state = initNewMatch(room.members.length);
    state.players = state.players.map((p, i) => ({
      ...p,
      id: room.members[i].id,
      name: room.members[i].name,
      isBot: false,
    }));
    room.state = startRound(state.players, 1, uid, state.id);
    room.version++;
    publish(tx, room);
  });
  return { ok: true };
});
function recordResults(tx: Transaction, room: Room) {
  if (room.state?.status !== "game_over") return;
  const standings = getPlayerStandings(room.state.players);
  const winner = standings[0];
  for (const member of room.members) {
    const result = {
      id: room.state.id,
      date: room.state.completedAt ?? new Date().toISOString(),
      roundsPlayed: room.state.roundNumber,
      winner: { name: winner.name, score: winner.totalScore },
      players: standings.map((p) => ({
        name: p.name,
        isBot: false,
        isYou: p.id === member.id,
        score: p.totalScore,
        rank: p.rank,
      })),
      synced: true,
    };
    tx.set(db.doc(`users/${member.id}/matches/${result.id}`), result);
  }
}
export const roomAction = onCall(options, async (request) => {
  const uid = user(request);
  const code = roomCode(request.data?.code);
  const action = request.data?.action as GameAction;
  if (!action || !["play", "draw", "next", "restart"].includes(action.type))
    throw new HttpsError("invalid-argument", "Unknown move.");
  await db.runTransaction(async (tx) => {
    const room = (await tx.get(db.doc(`rooms/${code}`))).data() as
      Room | undefined;
    assertRoom(room);
    if (!room.state || !room.members.some((m) => m.id === uid))
      throw new HttpsError("permission-denied", "Join this table first.");
    if (room.version !== request.data?.version)
      throw new HttpsError(
        "aborted",
        "The table changed. Try your move again.",
      );
    if (
      (action.type === "next" || action.type === "restart") &&
      room.hostId !== uid
    )
      throw new HttpsError("permission-denied", "Only the host can deal.");
    if (action.type === "restart") {
      if (room.state.status !== "game_over" || room.members.length < 2)
        throw new HttpsError(
          "failed-precondition",
          "Finish this match and keep at least two players seated.",
        );
      const fresh = initNewMatch(room.members.length);
      fresh.players = fresh.players.map((p, i) => ({
        ...p,
        id: room.members[i].id,
        name: room.members[i].name,
        isBot: false,
      }));
      room.state = startRound(fresh.players, 1, room.hostId, fresh.id);
      room.version++;
      publish(tx, room);
      return;
    }
    const index = room.state.players.findIndex((p) => p.id === uid);
    const next = applyAction(room.state, index, action);
    if (next === room.state)
      throw new HttpsError(
        "failed-precondition",
        "That move is not legal on this turn.",
      );
    room.state = next;
    room.version++;
    publish(tx, room);
    recordResults(tx, room);
  });
  return { ok: true };
});
export const leaveRoom = onCall(options, async (request) => {
  const uid = user(request);
  const code = roomCode(request.data?.code);
  await db.runTransaction(async (tx) => {
    const room = (await tx.get(db.doc(`rooms/${code}`))).data() as
      Room | undefined;
    if (!room || !room.members.some((m) => m.id === uid)) return;
    if (room.members.length === 1) {
      room.closed = true;
      room.version++;
      publish(tx, room);
      return;
    }
    if (room.hostId === uid)
      room.hostId = room.members.find((m) => m.id !== uid)!.id;
    if (room.state?.status === "playing") {
      const index = room.state.players.findIndex((p) => p.id === uid);
      const departing = room.state.players[index];
      room.state = {
        ...room.state,
        players: room.state.players.map((p) =>
          p.id === uid
            ? {
                ...p,
                hand: [],
                eliminated: true,
                eliminatedRound: room.state!.roundNumber,
              }
            : p,
        ),
        deck: [...room.state.deck, ...departing.hand],
      };
      if (room.state.currentPlayerIndex === index)
        room.state.currentPlayerIndex = getNextPlayerIndex(room.state, index);
      if (isMatchOver(room.state.players)) {
        room.state.status = "game_over";
        room.state.completedAt = new Date().toISOString();
        room.state.winner = getPlayerStandings(room.state.players)[0];
      }
      room.state.statusMessage = `${departing.name} left and forfeited their seat.`;
    } else if (room.state && room.state.status !== "game_over") {
      room.state.players = room.state.players.map((p) =>
        p.id === uid
          ? { ...p, eliminated: true, eliminatedRound: room.state!.roundNumber }
          : p,
      );
      if (isMatchOver(room.state.players)) {
        room.state.status = "game_over";
        room.state.completedAt = new Date().toISOString();
        room.state.winner = getPlayerStandings(room.state.players)[0];
      }
    }
    room.version++;
    recordResults(tx, room);
    room.members = room.members.filter((m) => m.id !== uid);
    publish(tx, room);
    tx.delete(db.doc(`users/${uid}/rooms/${code}`));
  });
  return { ok: true };
});
