# fiveohtwo · Card Club

A single-player **502** card game built with React Native and Expo. One human plays against 1–5 computer opponents. The rules follow the [instructor’s reference game](https://502-game.vercel.app/); the green, ivory and gold interface is our own design. No multiplayer, voice or chat features are included in this submission.

## Group members

| Name                  | Registration number |
| --------------------- | ------------------- |
| Muhammad Dawood Javed | 23i-3038            |
| Shafiq Ullah          | 22i-2556            |

Selected game: **502** · Course: **Software for Mobile Devices**

## Run the app

Install Node **24.12+** and Expo Go compatible with **Expo SDK 58**.

```sh
npm ci
npm start
```

Scan the QR code using the iPhone camera or Expo Go on Android. Keep the phone and computer on the same network. If the connection times out, use:

```sh
npm run start:tunnel
```

Keep the terminal running. `npm run web` opens the browser preview. See [Expo Go troubleshooting](EXPO_GO_TROUBLESHOOTING.md) for network issues.

## Features

- One human against 1–5 bots using the same legal-move engine.
- Match suit/rank, wild Jacks and suit selection, stacking 2s, Ace attacks, answerable 8 skips and the 7♥ finish.
- One card per move; drawing ends the turn, including when the drawn card is a Jack.
- Multi-round scoring, 502-point elimination, correct next-round starter and replay.
- Circular table, clear turn prompts, highlighted legal moves, animated dealing/drawing/throwing, haptics and Lottie celebration.
- Scoreboard, move log, automatic game resume and offline match history.
- Firebase Firestore score history with anonymous authentication and private user records. Offline saves retry when history is reopened.

## Firebase bonus

Copy `.env.example` to `.env` and add your Firebase web-app configuration. Enable Anonymous Authentication and Firestore, then deploy `firestore.rules`. See [Firebase setup](FIREBASE_SETUP.md). The app remains playable without Firebase; cloud history requires configuration and internet. Client configuration is public, but `.env` is excluded from Git. Never use service-account credentials in the app.

## Validation

```sh
npm run lint
npm run typecheck
npm test
```

The engine suite covers rule edge cases and 500 seeded complete matches, checking deck uniqueness and conservation after every action. See [rules audit](RULES_AUDIT.md) for rule details and reference ambiguities.

## Code map

`package.json` points to Expo Router → `src/app/_layout.tsx` creates navigation → `src/app/index.tsx` exports `HomeScreen` → Start calls `start()` → the `/game` route exports `GameScreen` → its initialization effect calls `initNewMatch()` → `startRound()` deals the cards → React renders `TableScene` and `CardComponent`.

Actions pass through `applyAction()` in `src/game/gameEngine.ts`; `src/game/rules.ts` checks legal moves and scoring. `botAI.ts` chooses legal computer moves. `setState()` updates the table after every action. `src/services/firebase.ts` saves finished matches locally and syncs them to Firestore. `src/types/game.ts` defines the shared TypeScript structures.

Animation dependencies are visible in `package.json`: `lottie-react-native` for celebration; React Native `Animated` handles card motion.

## Submission evidence

See [submission media](submission/README.md) for screenshots and gameplay recordings, with the capture platform clearly identified. Repository URL: [dawoodjaved5/fiveohtwo-card-club](https://github.com/dawoodjaved5/fiveohtwo-card-club). The owner must make it public or give the instructor access, and submit its URL on GCR before **16 December 2026, 11:59 PM Pakistan time**. Do not update the repository after that deadline.
