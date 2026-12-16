# fiveohtwo · Card Club

A **single-player 502 card game** built with React Native and Expo, based on the [instructor’s reference game](https://502-game.vercel.app/). One human plays against 1–5 computer opponents, with our own interface, animated cards, scoring, replay and Firebase score history.

## Group members

| Name | Registration number |
| --- | --- |
| Muhammad Dawood Javed | 23i-3038 |
| Shafiq Ullah | 22i-2556 |

## Run

Use Node **24.12+** and Expo Go compatible with **Expo SDK 58**.

```sh
npm ci
npm start
```

Scan the QR code on your phone. Keep the computer and phone on the same network. If the connection times out, run `npm run start:tunnel` instead. Keep the terminal running. For a browser preview, run `npm run web`.

## Firebase score history

Copy `.env.example` to `.env` and fill in the Firebase web-app configuration. Enable **Anonymous Authentication** and **Firestore**, then deploy `firestore.rules` to your Firebase project. Restart Expo after changing `.env`.

Completed matches appear in History and sync to Firestore when connected. Offline results are stored on the device. Firebase configuration is required for cloud sync, but the game works offline without it. Do not put service-account keys in the app.

## Submission files

- [Screenshots](submission/screenshots/): actual iPhone captures of home, gameplay, Jack suit selection and a round result.
- Gameplay video: pending capture and upload by the group. Save it as `submission/gameplay.mp4`.

## Checks

```sh
npm run lint
npm run typecheck
npm test
```
