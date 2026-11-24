import {
  getFunctions,
  httpsCallable,
  connectFunctionsEmulator,
} from "firebase/functions";
import { doc, onSnapshot } from "firebase/firestore";
import {
  db,
  firebaseApp,
  getUserId,
  usingEmulators,
  emulatorHost,
  cloudConfigured,
} from "./firebase";
import { GameAction, GameState } from "../types/game";
export interface RoomView {
  code: string;
  hostId: string;
  members: { id: string; name: string; ready: boolean }[];
  state: GameState | null;
  version: number;
  closed?: boolean;
  fromCache?: boolean;
}
export const onlineRoomsEnabled =
  cloudConfigured &&
  (usingEmulators || process.env.EXPO_PUBLIC_ENABLE_ONLINE_ROOMS === "true");
const functions = firebaseApp ? getFunctions(firebaseApp) : null;
if (usingEmulators && functions)
  connectFunctionsEmulator(functions, emulatorHost, 5001);
export function roomError(error: unknown): string {
  const code = (error as { code?: string })?.code || "";
  if (code.endsWith("not-found"))
    return "That table is unavailable. Check the code or create a new room.";
  if (
    code.includes("unavailable") ||
    code.includes("deadline") ||
    code.includes("network")
  )
    return "Connection interrupted. Your seat is safe—please try again.";
  return error instanceof Error
    ? error.message.replace(/^Firebase: /, "")
    : "Could not reach the table. Please try again.";
}
async function call<T>(name: string, data: unknown): Promise<T> {
  await getUserId();
  if (!firebaseApp) throw new Error("Firebase is not configured.");
  return (
    await httpsCallable<unknown, T>(functions!, name, {
      timeout: 15000,
    })(data)
  ).data;
}
export const createRoom = (name: string) =>
  call<{ code: string }>("createRoom", { name });
export const joinRoom = (code: string, name: string) =>
  call<{ code: string }>("joinRoom", { code, name });
export const setRoomReady = (code: string, ready: boolean) =>
  call("setRoomReady", { code, ready });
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
    { includeMetadataChanges: true },
    (s) => {
      if (!s.exists() && s.metadata.fromCache) return;
      onChange(
        s.exists()
          ? { ...(s.data() as RoomView), fromCache: s.metadata.fromCache }
          : null,
      );
    },
    onError,
  );
}
