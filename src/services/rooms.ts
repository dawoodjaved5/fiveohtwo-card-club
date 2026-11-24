import { getFunctions, httpsCallable } from "firebase/functions";
import { doc, onSnapshot } from "firebase/firestore";
import { db, firebaseApp, getUserId } from "./firebase";
import { GameAction, GameState } from "../types/game";
export interface RoomView {
  code: string;
  hostId: string;
  members: { id: string; name: string }[];
  state: GameState | null;
  version: number;
  closed?: boolean;
}
async function call<T>(name: string, data: unknown): Promise<T> {
  await getUserId();
  if (!firebaseApp) throw new Error("Firebase is not configured.");
  return (
    await httpsCallable<unknown, T>(getFunctions(firebaseApp), name, {
      timeout: 15000,
    })(data)
  ).data;
}
export const createRoom = (name: string) =>
  call<{ code: string }>("createRoom", { name });
export const joinRoom = (code: string, name: string) =>
  call<{ code: string }>("joinRoom", { code, name });
export const startRoom = (code: string) => call("startRoom", { code });
export const leaveRoom = (code: string) => call("leaveRoom", { code });
export const roomAction = (code: string, version: number, action: GameAction) =>
  call("roomAction", { code, version, action });
export async function watchRoom(
  code: string,
  onChange: (view: RoomView | null) => void,
  onError: (error: Error) => void,
) {
  const uid = await getUserId();
  if (!db) throw new Error("Firebase is not configured.");
  return onSnapshot(
    doc(db, "users", uid, "rooms", code),
    (s) => onChange(s.exists() ? (s.data() as RoomView) : null),
    onError,
  );
}
