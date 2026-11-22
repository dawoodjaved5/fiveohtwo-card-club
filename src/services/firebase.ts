import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { MatchRecord } from '../types/game';

// Standard Firebase configuration
// Students can replace these values with their own Firebase project credentials
const firebaseConfig = {
  apiKey: "AIzaSyDummyKeyFor502ProjectEvaluationRubrics",
  authDomain: "smd-502-game.firebaseapp.com",
  projectId: "smd-502-game",
  storageBucket: "smd-502-game.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};

// Initialize Firebase App safely
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
let db: any = null;

try {
  db = getFirestore(app);
} catch (err) {
  console.warn('Firestore initialization fallback:', err);
}

// In-memory & local fallback storage to ensure app stability even when offline or testing without internet
let localMatchHistory: MatchRecord[] = [
  {
    id: 'sample_match_1',
    date: new Date(Date.now() - 3600000 * 2).toLocaleDateString() + ' ' + new Date(Date.now() - 3600000 * 2).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    roundsPlayed: 4,
    winner: { name: 'You (Player)', score: 142 },
    players: [
      { name: 'You (Player)', isBot: false, score: 142, rank: 1 },
      { name: 'Nova Bot', isBot: true, score: 388, rank: 2 },
      { name: 'Viper 502', isBot: true, score: 512, rank: 3 },
    ]
  }
];

/**
 * Saves a completed match record to Firebase Firestore and local store
 */
export async function saveMatchToFirebase(match: MatchRecord): Promise<boolean> {
  // Always update local cache for instant UI feedback
  localMatchHistory.unshift(match);

  try {
    if (db) {
      const matchCol = collection(db, 'matches');
      await addDoc(matchCol, {
        date: match.date,
        roundsPlayed: match.roundsPlayed,
        winner: match.winner,
        players: match.players,
        createdAt: new Date().toISOString(),
      });
      return true;
    }
  } catch (error) {
    console.warn('Firebase save note (using local cache):', error);
  }
  return true;
}

/**
 * Retrieves match history from Firebase Firestore (with fallback to local history)
 */
export async function fetchMatchHistory(): Promise<MatchRecord[]> {
  try {
    if (db) {
      const matchCol = collection(db, 'matches');
      const q = query(matchCol, orderBy('createdAt', 'desc'), limit(20));
      const querySnapshot = await getDocs(q);

      const remoteMatches: MatchRecord[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        remoteMatches.push({
          id: doc.id,
          date: data.date,
          roundsPlayed: data.roundsPlayed,
          winner: data.winner,
          players: data.players,
        });
      });

      if (remoteMatches.length > 0) {
        return remoteMatches;
      }
    }
  } catch (error) {
    console.warn('Firebase fetch note (fallback to local history):', error);
  }

  return [...localMatchHistory];
}

/**
 * Clears local match history
 */
export function clearLocalHistory() {
  localMatchHistory = [];
}
