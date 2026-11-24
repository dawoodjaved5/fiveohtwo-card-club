import { AppState } from "react-native";
import {
  cloudConfigured,
  getRoomAccessToken,
  saveMatchToFirebase,
  fetchMatchHistory,
} from "./firebase";
import { GameAction, GameState, MatchRecord } from "../types/game";
export interface RoomView {
  code: string;
  hostId: string;
  members: { id: string; name: string; ready: boolean; connected?: boolean }[];
  state: GameState | null;
  version: number;
  closed?: boolean;
  fromCache?: boolean;
}
const server = (process.env.EXPO_PUBLIC_ROOM_SERVER_URL || "").replace(
  /\/$/,
  "",
);
export const roomStorageKey = `502.room.cloudflare:${server}`;
export const onlineRoomsEnabled =
  cloudConfigured &&
  /^https?:\/\//.test(server) &&
  (__DEV__ || server.startsWith("https://"));
class RoomError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export function roomError(error: unknown): string {
  if (
    error instanceof Error &&
    (error instanceof RoomError || error.message.startsWith("This seat"))
  )
    return error.message;
  return "Connection interrupted. Your seat is safe—please try again.";
}
async function call<T>(
  path: string,
  data?: unknown,
  refreshed = false,
): Promise<T> {
  if (!onlineRoomsEnabled)
    throw new RoomError("The room server is not configured yet.", 503);
  const token = await getRoomAccessToken(refreshed);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let response: Response;
  try {
    response = await fetch(`${server}${path}`, {
      method: data === undefined ? "GET" : "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: data === undefined ? undefined : JSON.stringify(data),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 401 && !refreshed) return call<T>(path, data, true);
  const value = await response.json();
  if (!response.ok)
    throw new RoomError(
      value.error || "Could not reach the table.",
      response.status,
    );
  return value as T;
}
export const createRoom = (name: string) =>
  call<{ code: string }>("/rooms", { name });
export const joinRoom = (code: string, name: string) =>
  call<{ code: string }>(`/rooms/${code}/join`, { name });
export const setRoomReady = (code: string, ready: boolean) =>
  call(`/rooms/${code}/ready`, { ready });
export const startRoom = (code: string) => call(`/rooms/${code}/start`, {});
export const leaveRoom = (code: string) => call(`/rooms/${code}/leave`, {});
export const roomAction = (code: string, version: number, action: GameAction) =>
  call(`/rooms/${code}/action`, { version, action });
export async function syncRoomHistory() {
  if (!onlineRoomsEnabled) return;
  const records = await call<MatchRecord[]>("/history");
  const saved = await fetchMatchHistory();
  await Promise.all(
    records
      .filter((record) => !saved.some((r) => r.id === record.id && r.synced))
      .map((record) => saveMatchToFirebase(record)),
  );
}
export async function watchRoom(
  code: string,
  onChange: (view: RoomView | null) => void,
  onError: (error: Error) => void,
) {
  let stopped = false;
  let socket: WebSocket | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let last: RoomView | undefined;
  let delay = 1000;
  let generation = 0;
  const pause = () => {
    generation++;
    clearTimeout(retry);
    clearInterval(heartbeat);
    if (socket) {
      socket.onclose = null;
      socket.close();
      socket = undefined;
    }
    if (last) onChange({ ...last, fromCache: true });
  };
  const connect = async () => {
    if (stopped) return;
    const attempt = ++generation;
    try {
      const { ticket } = await call<{ ticket: string }>(
        `/rooms/${code}/ticket`,
        {},
      );
      if (stopped || attempt !== generation) return;
      const ws = new WebSocket(
        `${server.replace(/^http/, "ws")}/rooms/${code}/socket?ticket=${encodeURIComponent(ticket)}`,
      );
      socket = ws;
      let heard = Date.now();
      ws.onmessage = (event) => {
        heard = Date.now();
        if (event.data === "pong") return;
        try {
          const view = JSON.parse(event.data) as RoomView;
          if (last && view.version < last.version) return;
          last = { ...view, fromCache: false };
          delay = 1000;
          onChange(last);
        } catch {
          onError(new Error("The table sent an unreadable update."));
        }
      };
      ws.onopen = () => {
        clearInterval(heartbeat);
        heartbeat = setInterval(() => {
          if (Date.now() - heard > 60000) {
            ws.close();
            return;
          }
          if (ws.readyState === WebSocket.OPEN) ws.send("ping");
        }, 25000);
      };
      ws.onerror = () => {
        ws.close();
      };
      ws.onclose = (event) => {
        clearInterval(heartbeat);
        if (last) onChange({ ...last, fromCache: true });
        if (event.code === 4001 && !stopped) {
          stopped = true;
          onError(
            new Error(
              "This seat is open in another window. Reopen the table here to reconnect.",
            ),
          );
          return;
        }
        if (!stopped && attempt === generation) {
          retry = setTimeout(connect, delay);
          delay = Math.min(15000, delay * 2);
        }
      };
    } catch (error) {
      if (stopped || attempt !== generation) return;
      if (error instanceof RoomError && [403, 404].includes(error.status)) {
        onChange(null);
        return;
      }
      onError(error instanceof Error ? error : new Error("Could not connect."));
      retry = setTimeout(connect, delay);
      delay = Math.min(15000, delay * 2);
    }
  };
  const listener = AppState.addEventListener("change", (state) => {
    pause();
    if (state === "active") void connect();
  });
  void connect();
  return () => {
    stopped = true;
    listener.remove();
    pause();
  };
}
