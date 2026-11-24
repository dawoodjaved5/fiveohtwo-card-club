import { DurableObject } from "cloudflare:workers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  applyAction,
  getNextPlayerIndex,
  initNewMatch,
  startRound,
} from "../../src/game/gameEngine";
import { getPlayerStandings, isMatchOver } from "../../src/game/rules";
import type { GameAction, GameState, MatchRecord } from "../../src/types/game";
interface Env {
  ROOMS: DurableObjectNamespace<GameRoom>;
  PLAYERS: DurableObjectNamespace<PlayerInbox>;
  FIREBASE_PROJECT_ID: string;
  AUTH_EMULATOR_URL?: string;
}
interface Member {
  id: string;
  name: string;
  ready: boolean;
}
interface Room {
  code: string;
  hostId: string;
  members: Member[];
  participants: Member[];
  state: GameState | null;
  version: number;
  createdAt: number;
  closed: boolean;
}
class Fault extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
const json = (data: unknown, status = 200) => Response.json(data, { status });
const keys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);
async function identity(req: Request, env: Env) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) throw new Fault(401, "Sign in to play.");
  if (env.AUTH_EMULATOR_URL) {
    const host = new URL(req.url).hostname;
    if (
      !["127.0.0.1", "localhost"].includes(host) ||
      !env.FIREBASE_PROJECT_ID.startsWith("demo-") ||
      !/^http:\/\/127\.0\.0\.1:9099$/.test(env.AUTH_EMULATOR_URL)
    )
      throw new Fault(401, "Local authentication is unavailable.");
    const r = await fetch(
      `${env.AUTH_EMULATOR_URL}/identitytoolkit.googleapis.com/v1/accounts:lookup?key=local`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      },
    );
    const body = (await r.json()) as { users?: { localId: string }[] };
    if (!r.ok || !body.users?.[0])
      throw new Fault(401, "Your session expired.");
    return body.users[0].localId;
  }
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
      algorithms: ["RS256"],
    });
    if (!payload.sub || payload.sub.length > 128) throw new Error();
    return payload.sub;
  } catch {
    throw new Fault(401, "Your session expired.");
  }
}
async function body(req: Request): Promise<Record<string, any>> {
  const text = await req.text();
  if (text.length > 8192) throw new Fault(413, "Request too large.");
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Fault(400, "Invalid request.");
  }
}
function name(v: unknown) {
  if (typeof v !== "string" || !v.trim() || v.length > 18)
    throw new Fault(400, "Use a name between 1 and 18 characters.");
  return v.trim();
}
function code() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (n) => alphabet[n % alphabet.length],
  ).join("");
}
async function forward(
  stub: DurableObjectStub,
  path: string,
  uid: string,
  data: unknown,
) {
  return stub.fetch(
    new Request(`https://internal/${path}`, {
      method: "POST",
      headers: { "x-user-id": uid },
      body: JSON.stringify(data),
    }),
  );
}
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    try {
      const url = new URL(req.url);
      const parts = url.pathname.split("/").filter(Boolean);
      if (url.pathname === "/health")
        return json({ ok: true, service: "fiveohtwo-rooms" });
      if (
        parts[0] === "rooms" &&
        parts[2] === "socket" &&
        /^[A-Z]{6}$/.test(parts[1] || "")
      )
        return env.ROOMS.get(env.ROOMS.idFromName(parts[1])).fetch(req);
      const uid = await identity(req, env);
      let response: Response;
      if (url.pathname === "/history" && req.method === "GET")
        response = await forward(
          env.PLAYERS.get(env.PLAYERS.idFromName(uid)),
          "history",
          uid,
          {},
        );
      else if (url.pathname === "/rooms" && req.method === "POST") {
        const data = await body(req);
        data.name = name(data.name);
        const limit = await forward(
          env.PLAYERS.get(env.PLAYERS.idFromName(uid)),
          "reserve",
          uid,
          {},
        );
        if (!limit.ok)
          throw new Fault(
            429,
            "Please wait a minute before making another table.",
          );
        let result: Response | undefined;
        for (let attempt = 0; attempt < 5; attempt++) {
          const c = code();
          result = await forward(
            env.ROOMS.get(env.ROOMS.idFromName(c)),
            "create",
            uid,
            { ...data, code: c },
          );
          if (result.status !== 409) break;
        }
        response = result!;
      } else if (
        parts[0] === "rooms" &&
        /^[A-Z]{6}$/.test(parts[1] || "") &&
        (req.method === "GET" || req.method === "POST")
      ) {
        const operation = req.method === "GET" ? "view" : parts[2];
        if (
          ![
            "view",
            "join",
            "ready",
            "start",
            "action",
            "leave",
            "ticket",
          ].includes(operation)
        )
          throw new Fault(404, "Unknown operation.");
        response = await forward(
          env.ROOMS.get(env.ROOMS.idFromName(parts[1])),
          operation,
          uid,
          req.method === "POST" ? await body(req) : {},
        );
      } else throw new Fault(404, "Table unavailable.");
      const headers = new Headers(response.headers);
      Object.entries(cors).forEach(([k, v]) => headers.set(k, v));
      return new Response(response.body, { status: response.status, headers });
    } catch (e) {
      const err =
        e instanceof Fault
          ? e
          : new Fault(503, "Connection interrupted. Try again.");
      return Response.json(
        { error: err.message },
        { status: err.status, headers: cors },
      );
    }
  },
};
export class PlayerInbox extends DurableObject<Env> {
  async fetch(req: Request) {
    const path = new URL(req.url).pathname;
    if (path === "/reserve")
      return this.ctx.blockConcurrencyWhile(async () => {
        const now = Date.now();
        const times = (
          (await this.ctx.storage.get<number[]>("creates")) || []
        ).filter((t) => now - t < 60000);
        if (times.length >= 5) return json({}, 429);
        times.push(now);
        await this.ctx.storage.put("creates", times);
        return json({ ok: true });
      });
    if (path === "/record") {
      const record = (await req.json()) as MatchRecord;
      await this.ctx.blockConcurrencyWhile(async () => {
        await this.ctx.storage.put(`match:${record.id}`, record);
        const records = await this.ctx.storage.list<MatchRecord>({
          prefix: "match:",
        });
        const oldest = [...records.entries()]
          .sort((a, b) => b[1].date.localeCompare(a[1].date))
          .slice(100);
        if (oldest.length)
          await this.ctx.storage.delete(oldest.map(([key]) => key));
      });
      return json({ ok: true });
    }
    const records = await this.ctx.storage.list<MatchRecord>({
      prefix: "match:",
    });
    return json(
      [...records.values()]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 100),
    );
  }
}
export class GameRoom extends DurableObject<Env> {
  private room: Room | undefined;
  private queue: Promise<unknown> = Promise.resolve();
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.room = await ctx.storage.get<Room>("room");
    });
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );
  }
  private view(uid: string) {
    const r = this.room!;
    return {
      ...r,
      participants: undefined,
      createdAt: undefined,
      members: r.members.map((m) => ({
        ...m,
        connected: this.ctx
          .getWebSockets()
          .some((s) => s.deserializeAttachment()?.uid === m.id),
      })),
      state: r.state
        ? {
            ...r.state,
            deck: r.state.deck.map((_, i) => ({
              id: `deck_${i}`,
              rank: "3",
              suit: "clubs",
            })),
            players: r.state.players.map((p) => ({
              ...p,
              hand:
                p.id === uid
                  ? p.hand
                  : p.hand.map((_, i) => ({
                      id: `hidden_${p.id}_${i}`,
                      rank: "3",
                      suit: "clubs",
                    })),
            })),
            winner: r.state.winner ? { ...r.state.winner, hand: [] } : null,
          }
        : null,
    };
  }
  private broadcast() {
    for (const s of this.ctx.getWebSockets()) {
      const uid = s.deserializeAttachment()?.uid;
      if (!this.room?.members.some((m) => m.id === uid) || this.room.closed) {
        s.close(1000, "Table closed");
        continue;
      }
      try {
        s.send(JSON.stringify(this.view(uid)));
      } catch {}
    }
  }
  private fresh() {
    const r = this.room!;
    const s = initNewMatch(r.members.length);
    s.players = s.players.map((p, i) => ({
      ...p,
      id: r.members[i].id,
      name: r.members[i].name,
      isBot: false,
    }));
    r.participants = [...r.members];
    r.state = startRound(s.players, 1, r.hostId, s.id);
  }
  private async results() {
    const r = this.room!;
    if (r.state?.status !== "game_over") return;
    const standings = getPlayerStandings(r.state.players);
    const winner = standings[0];
    for (const m of r.participants) {
      const result: MatchRecord = {
        id: r.state.id,
        date: r.state.completedAt!,
        roundsPlayed: r.state.roundNumber,
        winner: { name: winner.name, score: winner.totalScore },
        players: standings.map((p) => ({
          name: p.name,
          isBot: false,
          isYou: p.id === m.id,
          score: p.totalScore,
          rank: p.rank,
        })),
      };
      const response = await forward(
        this.env.PLAYERS.get(this.env.PLAYERS.idFromName(m.id)),
        "record",
        m.id,
        result,
      );
      if (!response.ok) throw new Error("Result storage unavailable");
    }
  }
  async fetch(req: Request): Promise<Response> {
    const task = this.queue.then(() => this.handle(req));
    this.queue = task.catch(() => {});
    return task;
  }
  private async handle(req: Request): Promise<Response> {
    try {
      const url = new URL(req.url);
      const op = url.pathname.split("/").pop();
      if (op === "socket") {
        const ticket = url.searchParams.get("ticket") || "";
        const saved = await this.ctx.storage.get<{
          uid: string;
          until: number;
        }>(`ticket:${ticket}`);
        await this.ctx.storage.delete(`ticket:${ticket}`);
        if (
          req.headers.get("upgrade") !== "websocket" ||
          !saved ||
          saved.until < Date.now() ||
          !this.room?.members.some((m) => m.id === saved.uid) ||
          this.room.closed
        )
          throw new Fault(401, "Reconnect to the table.");
        for (const s of this.ctx.getWebSockets())
          if (s.deserializeAttachment()?.uid === saved.uid)
            s.close(4001, "New connection");
        const pair = new WebSocketPair();
        this.ctx.acceptWebSocket(pair[1]);
        pair[1].serializeAttachment({ uid: saved.uid });
        this.broadcast();
        return new Response(null, { status: 101, webSocket: pair[0] });
      }
      const uid = req.headers.get("x-user-id")!;
      const data = await body(req);
      if (op === "create") {
        if (this.room) throw new Fault(409, "Code already exists.");
        const member = { id: uid, name: name(data.name), ready: true };
        this.room = {
          code: data.code,
          hostId: uid,
          members: [member],
          participants: [],
          state: null,
          version: 0,
          createdAt: Date.now(),
          closed: false,
        };
        await this.ctx.storage.put("room", this.room);
        await this.ctx.storage.setAlarm(Date.now() + 86400000);
        return json({ code: data.code });
      }
      const r = this.room;
      if (!r || r.closed || Date.now() - r.createdAt > 86400000)
        throw new Fault(404, "This table has closed or expired.");
      if (op === "join") {
        if (!r.members.some((m) => m.id === uid)) {
          if (r.state) throw new Fault(409, "This match already started.");
          if (r.members.length >= 6) throw new Fault(409, "The table is full.");
          r.members.push({ id: uid, name: name(data.name), ready: false });
          r.version++;
        }
      } else {
        const member = r.members.find((m) => m.id === uid);
        if (!member) throw new Fault(403, "Join this table first.");
        if (op === "view") return json(this.view(uid));
        if (op === "ticket") {
          const existing = await this.ctx.storage.list<{
            uid: string;
            until: number;
          }>({ prefix: "ticket:" });
          const stale = [...existing]
            .filter(([, t]) => t.until < Date.now() || t.uid === uid)
            .map(([k]) => k);
          if (stale.length) await this.ctx.storage.delete(stale);
          const ticket = crypto.randomUUID();
          await this.ctx.storage.put(`ticket:${ticket}`, {
            uid,
            until: Date.now() + 30000,
          });
          return json({ ticket });
        }
        if (op === "ready") {
          if (r.state || typeof data.ready !== "boolean")
            throw new Fault(409, "Readiness can only change in the lobby.");
          member.ready = data.ready;
          r.version++;
        } else if (op === "start") {
          if (r.hostId !== uid) throw new Fault(403, "Only the host can deal.");
          if (
            r.state ||
            r.members.length < 2 ||
            r.members.some((m) => !m.ready)
          )
            throw new Fault(
              409,
              "Seat at least two players and wait for everyone to be ready.",
            );
          this.fresh();
          r.version++;
        } else if (op === "action") {
          if (!r.state) throw new Fault(409, "Deal first.");
          if (data.version !== r.version)
            throw new Fault(409, "The table changed. Try your move again.");
          const a = data.action as GameAction;
          if (!a || !["play", "draw", "next", "restart"].includes(a.type))
            throw new Fault(400, "Unknown move.");
          if ((a.type === "next" || a.type === "restart") && uid !== r.hostId)
            throw new Fault(403, "Only the host can deal.");
          if (
            a.type === "play" &&
            (typeof a.cardId !== "string" ||
              (a.suit !== undefined &&
                !["hearts", "diamonds", "clubs", "spades"].includes(a.suit)))
          )
            throw new Fault(400, "Invalid card or suit.");
          if (a.type === "restart") {
            if (r.state.status !== "game_over" || r.members.length < 2)
              throw new Fault(
                409,
                "Finish the match and keep at least two players seated.",
              );
            await this.results();
            this.fresh();
          } else {
            const next = applyAction(
              r.state,
              r.state.players.findIndex((p) => p.id === uid),
              a,
            );
            if (next === r.state)
              throw new Fault(409, "That move is not legal on this turn.");
            r.state = next;
          }
          r.version++;
        } else if (op === "leave") {
          if (r.members.length === 1) r.closed = true;
          else {
            if (r.hostId === uid)
              r.hostId = r.members.find((m) => m.id !== uid)!.id;
            if (r.state && r.state.status !== "game_over") {
              const s = r.state;
              const index = s.players.findIndex((p) => p.id === uid);
              const p = s.players[index];
              s.deck.push(...p.hand);
              s.players = s.players.map((p) =>
                p.id === uid
                  ? {
                      ...p,
                      hand: [],
                      eliminated: true,
                      eliminatedRound: s.roundNumber,
                    }
                  : p,
              );
              if (s.currentPlayerIndex === index)
                s.currentPlayerIndex = getNextPlayerIndex(s, index);
              if (isMatchOver(s.players)) {
                s.status = "game_over";
                s.completedAt = new Date().toISOString();
                s.winner = getPlayerStandings(s.players)[0];
              }
              s.statusMessage = `${p.name} left and forfeited their seat.`;
            }
          }
          r.members = r.members.filter((m) => m.id !== uid);
          r.version++;
        } else throw new Fault(404, "Unknown operation.");
      }
      await this.ctx.storage.put("room", r);
      this.broadcast();
      if (r.state?.status === "game_over") {
        try {
          await this.results();
        } catch {
          await this.ctx.storage.setAlarm(Date.now() + 30000);
        }
      }
      return json(op === "join" ? { code: r.code } : { ok: true });
    } catch (e) {
      const error =
        e instanceof Fault
          ? e
          : new Fault(
              503,
              "The table could not process this request. Try again.",
            );
      return json({ error: error.message }, error.status);
    }
  }
  async alarm() {
    if (this.room && Date.now() - this.room.createdAt < 86400000) {
      try {
        await this.results();
      } catch {
        await this.ctx.storage.setAlarm(Date.now() + 30000);
        return;
      }
      await this.ctx.storage.setAlarm(this.room.createdAt + 86400000);
      return;
    }
    for (const s of this.ctx.getWebSockets()) s.close(1000, "Table expired");
    await this.ctx.storage.deleteAll();
    this.room = undefined;
  }
  webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    if (message === "ping") ws.send("pong");
  }
  webSocketClose(ws: WebSocket, code: number) {
    ws.close(code);
    this.broadcast();
  }
  webSocketError(ws: WebSocket) {
    ws.close(1011, "Reconnect");
  }
}
