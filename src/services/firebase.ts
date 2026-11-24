import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApps, initializeApp } from "firebase/app";
import { signInAnonymously, connectAuthEmulator } from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  setDoc,
  connectFirestoreEmulator,
} from "firebase/firestore";
import { persistentAuth } from "./auth";
import { MatchRecord } from "../types/game";
export const usingEmulators =
  process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS === "true";
export const emulatorHost =
  process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST || "127.0.0.1";
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: usingEmulators
    ? "demo-fiveohtwo"
    : process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
export const cloudConfigured = !!(
  config.apiKey &&
  config.projectId &&
  config.appId
);
const appName = usingEmulators ? "fiveohtwo-local" : "[DEFAULT]";
export const firebaseApp = cloudConfigured
  ? (getApps().find((a) => a.name === appName) ??
    initializeApp(config, appName))
  : null;
export const db = firebaseApp ? getFirestore(firebaseApp) : null;
if (usingEmulators && firebaseApp && db) {
  try {
    connectFirestoreEmulator(db, emulatorHost, 8080);
    connectAuthEmulator(
      persistentAuth(firebaseApp),
      `http://${emulatorHost}:9099`,
      { disableWarnings: true },
    );
  } catch {
    /* Already attached during development refresh. */
  }
}
const KEY = usingEmulators ? "502.history.emulator.v1" : "502.history.v2";
let authPromise: Promise<string> | null = null;
export async function getUserId(): Promise<string> {
  if (!firebaseApp)
    throw new Error(
      "Set up Firebase to open online rooms. Solo play is available offline.",
    );
  const auth = persistentAuth(firebaseApp);
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser.uid;
  if (!authPromise)
    authPromise = signInAnonymously(auth)
      .then((r) => r.user.uid)
      .finally(() => {
        authPromise = null;
      });
  return authPromise;
}
export async function getRoomAccessToken(
  forceRefresh = false,
): Promise<string> {
  await getUserId();
  return persistentAuth(firebaseApp!).currentUser!.getIdToken(forceRefresh);
}
async function localHistory(): Promise<MatchRecord[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
// Serialize read/modify/write operations so fast completions cannot overwrite records.
let queue: Promise<unknown> = Promise.resolve();
function serialized<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work, work);
  queue = next.catch(() => {});
  return next;
}
export async function saveMatchToFirebase(
  match: MatchRecord,
): Promise<boolean> {
  await serialized(async () => {
    const records = await localHistory();
    const existing = records.find((r) => r.id === match.id);
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify(
        [
          { ...match, synced: existing?.synced ?? false },
          ...records.filter((r) => r.id !== match.id),
        ].slice(0, 100),
      ),
    );
  });
  if (!db) return false;
  const sync = async () => {
    try {
      const uid = await getUserId();
      await setDoc(doc(db!, "users", uid, "matches", match.id), {
        ...match,
        synced: true,
      });
      await serialized(async () => {
        const records = await localHistory();
        await AsyncStorage.setItem(
          KEY,
          JSON.stringify(
            records.map((r) =>
              r.id === match.id ? { ...r, synced: true } : r,
            ),
          ),
        );
      });
      return true;
    } catch {
      return false;
    }
  };
  return bounded(sync(), false);
}
export async function fetchMatchHistory(): Promise<MatchRecord[]> {
  let records = await localHistory();
  if (db) {
    try {
      const uid = await bounded(getUserId(), null);
      if (!uid) return records;
      const snapshot = await bounded(
        getDocs(collection(db, "users", uid, "matches")),
        null,
      );
      if (!snapshot) return records;
      const remote = snapshot.docs.map(
        (d) => ({ ...d.data(), id: d.id, synced: true }) as MatchRecord,
      );
      records = [
        ...new Map([...records, ...remote].map((r) => [r.id, r])).values(),
      ].sort((a, b) => b.date.localeCompare(a.date));
      await serialized(() =>
        AsyncStorage.setItem(KEY, JSON.stringify(records.slice(0, 100))),
      );
      // Retry pending offline results, without blocking the history screen.
      for (const record of records.filter((r) => !r.synced))
        void saveMatchToFirebase(record).catch(() => {});
    } catch {
      /* Show device records when offline or permission is denied. */
    }
  }
  return records;
}

function bounded<T>(work: Promise<T>, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), 5000);
    work.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}
