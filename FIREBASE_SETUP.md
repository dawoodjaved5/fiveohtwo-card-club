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

## 3. Rooms use Cloudflare

The app now uses the Cloudflare Worker described in [CLOUDFLARE_SETUP.md](CLOUDFLARE_SETUP.md). Firebase Spark is sufficient for authentication and score history. Do not deploy `functions/` or upgrade to Blaze for this implementation.

## Local server verification

`npm run test:rooms:firebase` runs the legacy Auth, Firestore and Functions emulators using the demo project `demo-fiveohtwo`. It exercises create/join/start, move validation, room version checks, hidden hands, access rules, and leaving. It does not deploy or contact a real Firebase project. Java 21 or newer may be needed by current Firestore emulator releases.

## Troubleshooting

- `auth/operation-not-allowed`: enable Anonymous sign-in.
- `permission-denied` in history: deploy the checked-in Firestore rules to the project matching `.env`.
- Room connection failures: verify the Cloudflare URL and follow `CLOUDFLARE_SETUP.md`.
- A stale-version move: wait for the latest table snapshot and try again.
- Device saved / cloud pending: check internet, credentials, and rules, then refresh history.
- Never replace the rules with `allow read, write: if true`.

## Current project status (November 24, 2026)

Project `oh2-32eeb` is configured locally. Anonymous authentication, own-history reads, rejection of unrelated-user reads, and a genuine completed bot-match write/readback were verified against live Firestore using a separate anonymous verification account. Personal game history was not modified.

The project remains on Spark. The app uses Cloudflare for rooms, avoiding the Functions Blaze requirement. The room UI is enabled by `EXPO_PUBLIC_ROOM_SERVER_URL`.

## Play local rooms

Follow [CLOUDFLARE_SETUP.md](CLOUDFLARE_SETUP.md). The current app connects to Cloudflare, not callable Firebase Functions. The legacy Firebase room suite is available as `npm run test:rooms:firebase`.
