# Connect Firebase

Solo play, replay, resume and device history work without an account or backend. Online rooms and the Firebase bonus need your own Firebase project. Do not mark the bonus complete until you have verified a real saved result in Firestore.

## 1. Create the project and enable services

1. Open https://console.firebase.google.com/ and create a project.
2. Add a **Web app** using the `</>` button. Copy its public web configuration. This is the Firebase JavaScript SDK even though the app runs on mobile.
3. Open **Build → Authentication → Get started → Sign-in method** and enable **Anonymous**.
4. Open **Build → Firestore Database → Create database**. Use Standard edition and production mode. Choose a region appropriate for your users.
5. Copy `.env.example` to `.env` in this project. Fill all six values from your web configuration. Do not use a service-account JSON or private key. `.env` is excluded from Git.
6. Restart Expo after editing environment variables: `npx expo start --clear`.

The names must begin with `EXPO_PUBLIC_` exactly as in the example. These are public client configuration values, not server secrets. Firestore rules and authentication protect the data.

## 2. Deploy history security rules

Install Node **24.12 or newer** for the app tooling (Firebase JS SDK 13 requires it).

```sh
npx firebase-tools login
npx firebase-tools use --add
npx firebase-tools deploy --only firestore:rules
```

Select your own project when prompted. This publishes the checked-in `firestore.rules`; it does not enable public database access. Each anonymous user can access only their own score history and personalized room view.

Finish a solo match, open **Your match history**, and look for **SYNCED TO FIREBASE**. Verify the document at `users/<anonymous-user-id>/matches/<match-id>` in the console. Offline results are stored on the device and retried when you reopen history. Anonymous identity survives normal app restarts, but uninstalling/clearing app data creates a new identity. There is no account recovery or cross-device login in this app.

## 3. Deploy private rooms (optional for solo, required for online play)

Room moves are processed by callable Cloud Functions. The full deck and opponent hands never go to other clients. Deploying Cloud Functions requires a Firebase **Blaze** project; review Firebase pricing and budget alerts yourself before upgrading. Do not upgrade merely to demonstrate the history bonus: history alone does not require these room functions.

```sh
npm --prefix functions ci
npm --prefix functions run build
npx firebase-tools deploy --only functions,firestore:rules
```

The function runtime is Node 22; the app's local tooling uses Node 24. Functions are deployed in the default `us-central1` region. Deploy all five exports: `createRoom`, `joinRoom`, `startRoom`, `roomAction`, `leaveRoom`.

Test with two separate devices or browser profiles (two tabs in one profile share one anonymous user):

1. Choose **With friends → Enter the lounge**.
2. Create a room; share the six-letter code.
3. Join on the second device. The host starts when 2–6 players are seated.
4. Play a move; check the other device receives it. Only the current player can act.
5. Close/reopen the app and rejoin the saved room. The room lasts up to 24 hours.
6. Play to a result. The server saves every participant's result to Firestore.

The host deals subsequent rounds. Leaving an active match forfeits the seat; leaving as host closes the table. A disconnected player retains their turn until they reconnect or explicitly leave. Automatic reconnect forfeits and anti-abuse rate limiting are future improvements; this is a private friends-table service, not a public competitive platform. Old room documents are not automatically deleted; configure a retention job before operating it at scale.

## Local server verification

`npm run test:rooms` runs the Auth, Firestore and Functions emulators using the demo project `demo-fiveohtwo`. It exercises create/join/start, move validation, room version checks, hidden hands, access rules, and leaving. It does not deploy or contact a real Firebase project. Java 21 or newer may be needed by current Firestore emulator releases.

## Troubleshooting

- `auth/operation-not-allowed`: enable Anonymous sign-in.
- `permission-denied` in history: deploy the checked-in Firestore rules to the project matching `.env`.
- `not-found` when creating rooms: deploy functions to the same Firebase project.
- A stale-version move: wait for the latest table snapshot and try again.
- Device saved / cloud pending: check internet, credentials, and rules, then refresh history.
- Never replace the rules with `allow read, write: if true`.
