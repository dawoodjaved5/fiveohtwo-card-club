# Firebase score history

Solo gameplay, replay and device history work offline. The bonus uses **Firestore**, with no paid backend required.

1. Create a Firebase project and register a Web app.
2. Enable **Authentication → Anonymous** and create a Firestore database.
3. Copy `.env.example` to `.env`; fill the six public web-app configuration values. Do not put service-account keys in the app.
4. Deploy the private history rules:

```sh
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID
```

5. Restart Expo, finish a match and open history. Look for **SYNCED TO FIREBASE**, then verify `users/<anonymous-uid>/matches/<match-id>` in Firestore.

Anonymous identity persists across normal app restarts. Clearing app data creates a new identity; no account recovery or cross-device login is provided. Offline results are retained locally and retried when history is reopened.

`permission-denied` means rules/project configuration need checking. `auth/operation-not-allowed` means Anonymous Authentication is disabled. Never make the database publicly writable.

Diagnostic command: `node scripts/check-firebase.cjs --write`. It authenticates a separate verification user, checks private access, and writes/reads a completed bot-simulation result. It does not modify the player’s personal history or replace an actual device test.
