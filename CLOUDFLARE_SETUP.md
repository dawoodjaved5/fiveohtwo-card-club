# Free multiplayer rooms

The app uses Cloudflare Workers + SQLite-backed Durable Objects for rooms, Firebase anonymous authentication for identity, and Firebase Firestore for score history. Firebase Cloud Functions and a Blaze upgrade are **not needed**. Supabase is an alternative, but this backend shares the existing TypeScript game engine without a second rules implementation.

## Deploy

Use Node 24.12+ from the project root:

```sh
npm --prefix worker ci
cd worker
npx wrangler login
npm run deploy
```

Stay on the Workers **Free** plan. The SQLite migration in `worker/wrangler.jsonc` is required for free Durable Objects. Cloudflare supplies an HTTPS `workers.dev` URL; a domain purchase is unnecessary. Free quotas apply; exceeding a free quota makes requests fail until reset. See https://developers.cloudflare.com/durable-objects/platform/pricing/.

Add the deployed URL to the app's local `.env`:

```dotenv
EXPO_PUBLIC_ROOM_SERVER_URL=https://fiveohtwo-rooms.YOUR-SUBDOMAIN.workers.dev
```

Restart Metro with `npm run start:tunnel` or `npm start`. Public Firebase config remains in `.env`; no service-account key or Cloudflare token belongs in the app. The Worker verifies Firebase ID tokens against Google's signing keys and the project ID configured in `worker/wrangler.jsonc`.

## Play with friends

Each player opens the app on their own device, goes to Private Tables, and chooses a name. One creates a table and shares its six-letter code; everyone else joins and taps Ready. The host deals once at least two players are seated and everyone is ready. The server owns the deck, hands, turns and scores. Only your own hand is sent to your device.

Up to six players can join before the first deal. A disconnected player keeps their seat and can reconnect with the same app identity. Turns wait while that player is away; there is no automatic turn timer or bot takeover. Leaving explicitly forfeits the seat, and host duties transfer. The host can deal subsequent rounds and start a fresh match with the remaining players. Rooms expire 24 hours after creation. Anonymous identities are installation/browser-local and cannot be recovered after app data is cleared.

Completed online matches create personal result receipts in Cloudflare (latest 100). Active devices also save the result locally and sync it to Firestore. Opening the scorebook retrieves missed receipts and retries Firebase sync, including matches that ended while a player was disconnected. The scorebook shows whether a result has synced. A Cloudflare receipt alone does not satisfy the instructor's Firebase bonus; demonstrate the Firestore record too.

## Local development

```sh
# Terminal 1: local Cloudflare runtime, real Firebase authentication
npm run rooms:server
# Terminal 2: app pointing at that runtime
npm run web:rooms
```

Open `http://localhost:8085/rooms` and `http://127.0.0.1:8085/rooms` for two independent anonymous users. This mode stores rooms locally and uses the Firebase project in `.env` for authentication/history. A phone cannot reach a localhost backend; use the deployed HTTPS Worker URL for Expo Go.

## Isolated backend tests

```sh
# Terminal 1 (uses only the demo project):
npx firebase-tools emulators:start --project demo-fiveohtwo --only auth
# Terminal 2:
npm --prefix worker run dev:test
# Terminal 3:
npm run test:rooms
```

Tests use ports 9099 and 8788 only, never the deployed service. The test Worker verifies emulator tokens through the local Auth emulator. This path is rejected outside localhost or without a `demo-` project. Do not deploy the test environment. `npm run rooms:typecheck` checks backend types; app lint and typecheck remain separate.

`functions/` and `scripts/test-rooms.cjs` retain the earlier Firebase Functions prototype for reference. They are not used by the app's room adapter. `npm run test:rooms:firebase` is the legacy emulator suite.

## Current deployment

The configured service is `https://fiveohtwo-rooms.fiveohtwo-room-server.workers.dev` (deployed November 24, 2026). The local `.env` has been updated. Run `node scripts/check-cloudflare.cjs` to repeat the live smoke test; it creates isolated diagnostic identities and writes their actual online result to their own Firestore history. It does not use your personal game identity.
