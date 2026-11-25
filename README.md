# fiveohtwo · Card Club

An Expo / React Native interpretation of the **502** game at https://502-game.vercel.app/, with an original green, ivory and gold card-club interface. No voice or chat features.

## Run

Use Node **24.12+** (required by Firebase JS SDK 13).

```sh
npm ci
npx expo start
```

Scan the QR code using a compatible Expo Go on iOS or Android. `npm start` explicitly selects Expo Go; `npm run start:lan` also clears the cache. For an iPhone request timeout, see [EXPO_GO_TROUBLESHOOTING.md](EXPO_GO_TROUBLESHOOTING.md). For a browser preview: `npm run web`. This project uses Expo SDK 58; install an Expo Go/development build that supports this SDK. Routes live in `src/app/` and use Expo Router.

## What you can play

- Solo tables for 2–6 players with bots that follow the same legal-move engine.
- Exactly one card per move; drawing ends the turn.
- Stacking 2s, passed five-card Ace attacks, answerable skips, wild Jacks and the 7♥ instant finish.
- Correct suit-dependent penalties, multi-round elimination, winner protection with the all-cross lowest-total exception, and replay.
- Players seated around an oval felt table, spaced, scrollable hands, traditional pip cards, and animated deals, throws and draws.
- Scoreboard, move log, card-effect hints, reduced-motion support and Lottie victory animation.
- Automatic solo-table resume and completed-match history persisted on the device.
- Verified live Firebase history sync. Private rooms include readiness, automatic entry, reconnect views, host transfer and host-controlled rematches.
- Cloudflare Workers + SQLite Durable Objects host authoritative rooms on the Free plan. See `CLOUDFLARE_SETUP.md`; Firebase Blaze is not required.

Reference: [official 502 rules](https://502-game.vercel.app/rules), checked November 24, 2026. Notable corrections from the original project: no reverse 10, no multiple-card drops, no play-after-draw, and the match continues until one player remains rather than ending at the first elimination.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm --prefix worker ci
npm run rooms:typecheck
# Start the two local test servers described in CLOUDFLARE_SETUP.md, then:
npm run test:rooms
npx expo-doctor
npx expo export --platform all
```

The pure-engine suite includes fixed edge cases and 500 deterministic complete matches, checking all 52 cards remain unique and accounted for after every action. The room integration suite uses local Wrangler and the Firebase Auth emulator; it is separate from the dependency-free engine suite.

## Cloud and submission

- [FIREBASE_SETUP.md](FIREBASE_SETUP.md): Firebase history, authentication and rules.
- [CLOUDFLARE_SETUP.md](CLOUDFLARE_SETUP.md): free room deployment, local development and multiplayer tests.
- [VIVA_GUIDE.md](VIVA_GUIDE.md): file map and code walkthrough.
- [RULES_AUDIT.md](RULES_AUDIT.md): reference-rule alignment, 20 engine checks and mobile readability changes.
- [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md): evidence, build commands and demo sequence.
- `eas.json`: development, preview APK and production build profiles. EAS account/project setup and a device test are still required before distributing a build.

Do not claim a deployed Firebase bonus until the cloud save has been demonstrated. Device persistence is useful offline functionality, not a substitute for the required Firebase bonus. Do not prefill instructor marks or claim guaranteed grades.

## Source layout

`src/game/` contains platform-independent rules and state transitions. `src/screens/` composes the mobile experience. `src/components/` contains reusable controls/cards. `src/services/` handles persistence, Firebase and room communication. `worker/` runs the authoritative Cloudflare room server using the same engine. `functions/` retains the earlier Firebase prototype for reference. Secrets and generated native folders are excluded from Git.
