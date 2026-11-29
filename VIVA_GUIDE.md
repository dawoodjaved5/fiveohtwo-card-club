# Understand and explain fiveohtwo

Read the code alongside this guide. A working app and genuine understanding matter more than memorized answers. Never claim guaranteed grades or a deployed cloud service that has not been verified.

## Rules you should demonstrate

502 is a shedding game for 2–6 players. Each gets seven cards. Play one matching suit/rank card or draw one, ending the turn. Play always moves forward. Jacks choose a suit; 7♥ wins a round instantly but its holder still scores remaining cards. Twos stack draws, A♠ starts a five-card attack that any Ace can pass, and eights pass a skip. Attacks must be answered with their matching type or accepted. A final 2/Ace attack is drawn before scoring. At 502 points a player is eliminated, except the round winner is normally protected. If all remaining totals reach 502, the lowest total wins. Otherwise continue until one player survives. The eligible player with the fewest round points starts next.

Scoring: 7♥/A♠ = 100; 2/8/J = 30; other Aces = 20; 10/Q/K = 10; others = 5. Explain why the suit must be available when calculating a card’s score.

## Open every file

| File | Purpose and what to understand |
| --- | --- |
| `package.json` / `package-lock.json` | App dependencies, exact dependency tree and run/check commands. Expo 58, React Native, Expo Router, Firebase, AsyncStorage, Lottie and gradients. Use `expo install` for SDK-compatible libraries. |
| `app.json` | App name, scheme, icon, bundle/package identifiers, portrait layout and router plugin. Native folders are generated, not edited by hand. |
| `tsconfig.json` | Strict TypeScript, Expo base configuration, modern JS library declarations and exclusion of the independently built backend. |
| `eslint.config.js` | Expo lint rules. |
| `.gitignore` | Keeps dependencies, credentials, caches and generated builds out of the repository. |
| `.env.example` | Public Firebase configuration names. Real `.env` remains local. |
| `eas.json` | Cloud build profiles, including an internally distributable Android APK. |
| `AGENTS.md` | Repository development instructions; not game/runtime code. |
| `src/app/_layout.tsx` | Expo Router stack, safe-area provider, status bar and recoverable error screen. |
| `src/app/index.tsx` | Home route. |
| `src/app/game.tsx` | Solo or online table route. |
| `src/app/rooms.tsx` | Online room lobby route. |
| `src/app/rules.tsx` | Rules route. A pushed screen leaves the game mounted, so returning does not start over. |
| `src/app/history.tsx` | History route. |
| `src/types/game.ts` | Card/suit/rank, players, penalties, match state, actions and history record types. |
| `src/utils/deck.ts` | Standard 52-card deck, Fisher–Yates shuffle, suit labels and suit-aware scoring. `Math.random` is sufficient for a casual solo deck; it is not cryptographic. |
| `src/game/rules.ts` | Legal-card checks, pending-attack precedence, round scoring, winner protection, elimination and standings. |
| `src/game/gameEngine.ts` | Pure state transitions: deal, play, draw/accept skip, next round, final-card attack, discard recycling and round/match completion. Invalid actions return the original state. |
| `src/game/tablePresentation.ts` | Seat order, normalized positions, stable hand sorting and deriving card travel from confirmed state changes. |
| `src/game/validation.ts` | Validates saved tables and card conservation before restoring untrusted device data. |
| `src/game/botAI.ts` | Chooses only legal moves; prefers 7♥ and shedding high-penalty cards. Chooses a Jack suit based on its remaining hand. It does not inspect opponents’ hands. |
| `src/constants/theme.ts` | Shared original green, cream and gold design tokens. |
| `src/components/ui.tsx` | Reusable mobile page, button, heading and scrollable modal sheet. Accessibility roles and disabled states. |
| `src/components/Celebration.tsx` / `Celebration.web.tsx` | Native Lottie result animation and a browser animation that works without a CDN. |
| `src/components/TableScene.tsx` | Oval table geometry, seated avatars, fanned hand, confirmed-state card flights and reduced-motion handling. Animation never changes game rules. |
| `src/components/CardComponent.tsx` | Card front/back, rank/suit, special-card badges, selection and legal-move highlight. It does not decide game rules. |
| `src/components/SuitPickerModal.tsx` | Requires a suit before a Jack can be played. |
| `src/screens/HomeScreen.tsx` | Player setup, 2–6 seats, solo/friends choice, saved-table resume and links. |
| `src/screens/GameScreen.tsx` | Orchestrates engine/bot actions, timers, screen/app focus, legal-card selection, animations, scores, results, restart, persistence and online snapshots. |
| `src/screens/RoomsScreen.tsx` | Create/join/share/start/rejoin/leave a private room. Shows clear unavailable/configuration states. |
| `src/screens/RulesScreen.tsx` | In-app explanation of the verified reference rules. |
| `src/screens/HistoryScreen.tsx` | Actual completed results, totals and cloud/device status; no fabricated sample matches. |
| `src/utils/navigation.ts` | Goes back safely after a deep link or browser reload, falling back to the home route. |
| `src/utils/haptics.ts` | Optional tactile feedback; asynchronous failures are caught so gameplay continues. |
| `src/services/auth.ts` | Browser Firebase auth persistence. |
| `src/services/auth.native.ts` | Native-specific Firebase auth persistence through AsyncStorage. Metro selects this file on iOS/Android. |
| `src/services/firebase.ts` | Configuration, anonymous identity, serialized device writes, idempotent cloud saves, bounded network waits and retry/merge logic. |
| `src/services/rooms.ts` | Authenticated Cloudflare HTTP actions and reconnecting personalized WebSocket updates. |
| `worker/src/index.ts` | Trusted Cloudflare room server: authenticated membership, private hands, serialized version-checked actions, host-only deals, forfeits and per-user result receipts. Shares the pure game engine. |
| `functions/package.json` / lock / `tsconfig.json` | Separate Node server dependencies and build output. App libraries never bundle the Admin SDK. |
| `firebase.json` / `firestore.rules` | Backend deployment/emulator settings and access control. Clients cannot read the authoritative full room or write room snapshots. |
| `scripts/create-brand.py` | Reproduces original launcher artwork with geometric cards and type using Pillow. |
| `scripts/check-firebase.cjs` / `scripts/start-local-rooms.cjs` | Live Firebase auth/privacy verification and local Cloudflare browser launch. |
| `scripts/test-engine.cjs` | Edge cases plus reproducible full-match simulations; checks 52-card conservation and turn/score behavior. |
| `scripts/test-rooms.cjs` | Disposable emulator tests of actual authenticated callable requests, private views, rules, concurrency and cloud results. |
| `assets/celebration.json` | Lottie animation played at match completion. Explain its integration and show `lottie-react-native` in `package.json`. |
| `assets/*.png` | App launcher, Android adaptive icon, splash and favicon images. |
| `README.md` / `FIREBASE_SETUP.md` / `SUBMISSION_CHECKLIST.md` / this file | Run, configure, submit and understand the project. |
| `LICENSE` | Source licensing. |

## Explain a move end to end

1. Tapping a legal card selects it in `GameScreen`.
2. Pressing Play opens the suit picker for a Jack or creates a `play` action.
3. Solo play calls `applyAction`. Online play sends the action and last room version to the Cloudflare Worker over authenticated HTTP.
4. `playTurn` verifies turn, card ownership, number of cards, active attack and suit/rank. It uses the card from the real hand, not a client-supplied card face.
5. It constructs new arrays rather than mutating existing React state. It removes the card and updates discard, suit, attack and next turn.
6. If the hand is empty or 7♥ was played, it applies any final draw, scores remaining cards, eliminates eligible players and returns round-over or game-over.
7. React rerenders. A bot turn is delayed and cancelled when the screen loses focus, the app backgrounds, the state changes or a table panel opens.

## Explain persistence honestly

AsyncStorage provides device persistence, including when offline. Firebase Firestore supplies the bonus cloud history. A completed match ID is also its document ID, so retries overwrite the same result instead of duplicating it. Device read/modify/write operations are serialized to avoid losing a result. Cloud failures never become a fake success indicator.

Firebase configuration alone is not a backend deployment. Online rooms require the Cloudflare Worker to be deployed and tested with two independent users. See CLOUDFLARE_SETUP.md. Anonymous identity is device-local; this project has no email login/recovery.

## Explain server authority and limits

The full room is server-only. The Cloudflare Durable Object serializes room actions and checks a version number so two simultaneous requests cannot both consume the same turn. WebSockets deliver a separate view to each participant; opponents’ cards and the draw deck become opaque backs. Client-supplied solo results are personal history, not a trusted public leaderboard.

Private-room limitations to mention if asked: no automatic timeout/forfeit for disconnected players, no competitive anti-cheat shuffle, no email/account recovery. Room creation is limited per identity, receipts retain the latest 100 matches, and rooms expire after 24 hours. Hosting transfers when the host leaves. The last departure closes the table. These do not change the card rules.

## Practice questions

- Why is 7♥ worth 100, and can its winner score points? Yes: remaining cards count; the winner is protected unless every remaining player reaches 502, when the lowest total wins.
- Why can’t a Jack answer a +2? Pending penalties take precedence over normal wild-card play.
- What happens when the last card is A♠? The next active player draws five before scoring, with no counterplay.
- Why doesn’t 10 reverse? The reference game has no reverse rule.
- Why does the match continue after one player crosses 502? Eliminations remove seats; the last active player wins.
- How do you prevent duplicate cards? Never manufacture a new deck mid-round; recycle only discards other than the top.
- How do you prevent double taps? The pure engine checks turns, and the online server rejects stale versions.
- Which animation package is present? Lottie React Native for the result animation, plus React Native Animated for card arrival.

## The card animation boundary

`cardTravels(before, after)` compares confirmed state snapshots. A changed discard animates a play from its actor's seat (or your hand) to the pile. Increased hand counts animate draws from the deck to that seat. A fresh round deals seven cards around the table. Draw flight data carries card IDs, never an opponent's hidden card face. Loading a saved mid-round table does not pretend to deal a new round.

`TableScene` calculates the same anchors for seats and travel, then uses native-driver transforms and opacity on iOS/Android and explicitly chooses the JavaScript driver on web. While a flight is visible, local input and bot scheduling pause; the engine's confirmed state remains authoritative. Reduce Motion removes the large travel animation. Hand sorting stays stable by suit/rank rather than rearranging every time a new card becomes playable.

Cloudflare verifies Firebase ID tokens, serializes room moves, stores state before broadcasting, and masks opponents’ hands. Hibernating WebSockets avoid an always-running server. PlayerInbox stores private result receipts; the app imports them into Firebase history on the next scorebook visit. The backend never embeds a Firebase service-account credential.

| New file | Purpose |
| --- | --- |
| `worker/wrangler.jsonc` | Free SQLite bindings, migration, Firebase project ID, isolated test environment. |
| `worker/package.json` / `package-lock.json` / `tsconfig.json` | Separate Worker dependencies and TypeScript configuration. |
| `scripts/test-cloudflare-rooms.cjs` | Local two-player protocol, privacy, match completion, concurrency and lifecycle tests. |
| `scripts/check-cloudflare.cjs` | Live deployment and Firestore smoke test in separate diagnostic accounts. |
| `CLOUDFLARE_SETUP.md` | Hosting, deployment, local development, limitations and test commands. |

## November 25 mobile readability update

`TableScene.tsx` places opponent statistics beside the portrait, computes a readable scrollable hand, measures its position for card-flight origins, and displays the turn panel. `CardComponent.tsx` uses PLAY/READY badges and whole-point gold borders; phone hands are upright to reduce transformed-edge artifacts. `GameScreen.tsx` keeps action buttons outside the scrolling table so they remain reachable on short phones. The shared `Button` accepts an optional subtitle. `RulesScreen.tsx` explicitly explains that drawing a Jack still ends the turn. No game rules or server protocol changed. `RULES_AUDIT.md` documents the verification, and the engine suite now includes a drawn-Jack regression and wild-card penalty-response cases.

## Reference-rule corrections

`calculateRoundPenalties` applies normal winner protection, with a separate all-cross-502 lowest-total exception. `getNextRoundStarter` selects by round penalty among eligible players before the new deal resets those penalties. `startRound` now deals and draws from the same pile end and returns forbidden openers to the bottom. `roundHistory.winnerId` remains the round winner; `state.winner` is the match winner once the game ends. These can differ after an all-cross 7♥ finish. The app explains the result and names the next starter. Both the app and Cloudflare Worker import the same corrected engine. See `RULES_AUDIT.md` for source precedence and unspecified-tie handling.
