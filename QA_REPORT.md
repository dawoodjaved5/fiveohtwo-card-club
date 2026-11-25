# Verification record

Checked November 24, 2026.

## Automated game checks

`npm test`: **15 checks passed**, including 500 reproducible complete matches at 2–6 players, with **87,547 simulated turns**. After every action the tests verify exactly 52 unique cards remain across hands, deck and discards. Fixed cases cover scoring, neutral openers, invalid actions, drawing, Jack declarations, 2 stacks, Ace attacks, answerable skips, instant finishes, final-card penalties, elimination, discard recycling and damaged saved data.

## Project checks

- Expo lint: passed.
- TypeScript: passed.
- Firebase Functions TypeScript build: passed.
- Expo Doctor: **20/20 passed**.
- Expo export: Android, iOS and web bundles generated. A bundle export is not a native device execution test.
- Dependency audits: app and server trees each reported **0 known vulnerabilities** after targeted updates.
- `git diff --check`: passed.

## Firebase emulator integration

Auth, Firestore and Functions emulators, disposable project `demo-fiveohtwo`. Passed using the patched Firebase Functions/Admin SDKs:

- Unauthenticated requests and non-host starts rejected.
- Create, join, duplicate join, start and late-join rejection.
- Rules prevent reading the full room or another user’s personalized view.
- A user sees their own cards; opponent hands and draw deck use opaque backs.
- Invalid and out-of-turn moves rejected.
- Concurrent same-version requests allow one move and reject the stale request.
- Server-driven legal actions complete a match and save results for both participants.
- Guest forfeit and host room closure.

This verifies the implementation locally. **Production Firebase auth/history is verified. The current Cloudflare room service is deployed and live-tested; it avoids the Functions Blaze requirement.**

## UI verification

Actual browser interaction at 390 × 844:

- Two- and six-player setup, selection and legal-card feedback.
- A four-round match completed through rendered controls.
- Jack choices, 7♥ finishes, 2 stacks, five-card Ace penalties and skip responses.
- Scores, round summary, match result, replay and move-log controls.
- Rules navigation preserves the table; solo table survives reload/resume.
- History shows the actual completed result after reload.
- Deep-linked/reloaded screens fall back home when no previous stack entry exists.
- Unconfigured lounge shows an honest unavailable state and allows solo play.

Additional checks for the redesigned table: actual 390 × 844 and 320 × 568 browser viewports, reachable controls on the smaller phone, and no document-level horizontal overflow. Native device coverage remains required.

## Owner verification still required

- Live Firebase auth/history and private access are verified. Rooms now use the deployed Cloudflare service; no Blaze upgrade is required.
- Install/run on the actual native demo device; verify Lottie, safe areas, Android back navigation, background/resume and offline launch.
- Capture native screenshots and a screen recording using that build.
- Complete the rubric’s names, registration numbers and honest self-assessment. Instructor marks remain blank.

## Redesign and Firebase follow-up

- Circular/oval seating, stable fan, wood/felt table, pip-based card faces and warm gold controls.
- Animated initial deals, own-hand throws, remote throws and draw-to-seat movement derive from confirmed game state. New cards stay hidden in the hand until their flight completes. Reduced-motion preference is respected.
- Real two-origin local room UI test: create/join, both users ready, automatic game entry, private different hands, synchronized play, Jack declaration, and draws.
- Expanded emulator suite passed readiness checks, host-only rematches, fresh scores/IDs, host transfer, version conflicts and existing room/game checks.
- Live project `oh2-32eeb`: anonymous sign-in, own-history read, unrelated-user read rejection, genuine completed bot-match write/readback in a separate anonymous verification account all passed.
- The earlier Firebase Functions deployment was blocked by Spark/Blaze. This has been superseded by Cloudflare Workers Free with SQLite-backed Durable Objects.

## Physical iPhone startup follow-up

The owner reported Expo Go “request timed out.” Metro was correctly in Expo Go mode and served SDK 58 manifests plus successful Android/iOS development bundles. An explicitly approved temporary Expo tunnel bypassed the LAN problem. The owner confirmed **the game opens on the physical iPhone** through the new QR code. Full native gameplay coverage remains separate from this startup confirmation.

Launch scripts now force `--go`, with explicit LAN/cache-clear and tunnel commands. Browser animations use the JS driver; iOS/Android retain the native driver. The official tunnel helper is a dev-only dependency with a scoped patched UUID dependency, retaining its v4 API. Dependency installation reported zero known vulnerabilities after that patch. See `EXPO_GO_TROUBLESHOOTING.md`.

## Cloudflare rooms — November 24, 2026

- Deployed `https://fiveohtwo-rooms.fiveohtwo-room-server.workers.dev` with SQLite Durable Objects and Firebase project ID `oh2-32eeb`; no billing upgrade or Firebase Functions deployment.
- Local integration: rejected absent/invalid tokens and nonmembers, enforced readiness/host permissions/six-seat capacity, masked all other hands and deck, delivered WebSocket snapshots, and accepted exactly one of two simultaneous same-version moves.
- Played complete 245-turn and 271-turn multiplayer matches through the server using only each player's own visible hand. Verified personalized result receipts, a fresh rematch, host transfer, forfeits and room closure.
- Live HTTPS smoke test: two isolated diagnostic Firebase identities, Google-signed token verification, create/join/ready/deal, WebSocket subscription, hidden-hand check, authoritative draw, explicit forfeit, personal result retrieval, and Firestore write/read-back. Diagnostic results were stored in their own accounts.
- App and Worker typechecks, Expo lint, and the 15-check engine suite (500 matches / 87,547 turns) passed. iOS and Android Hermes bundles exported successfully (4.3 MB each).
- Cloudflare server behavior has been tested through the actual app in two browser origins. Physical two-phone online gameplay still needs the owner's device test. The earlier iPhone Expo Go startup was confirmed by the owner.
- A disconnected player holds their seat; there is deliberately no automatic timer or bot takeover. Clearing anonymous app data loses that identity. Rooms expire after 24 hours; latest 100 online receipts are retained per user.

Live app evidence is saved in `submission/cloudflare/`: two-player readiness, card play/draw, and state recovery after reload at a phone-sized browser viewport.

## Mobile readability and rule audit — November 25, 2026

The reported drawn Jack was verified against the reference and reproduced deterministically: drawing ends the turn; the Jack becomes playable on the next normal turn. No gameplay rule change was needed. The suite now has 17 checks, including a drawn-Jack regression and real in-hand wild-card rejection under all three attacks; the 500-match simulation still covers 87,547 turns. See `RULES_AUDIT.md`.

Opponent statistics, gold PLAY/READY markers, hand spacing, turn instructions, card edges and fixed bottom controls were updated. Responsive browser evidence is in `submission/mobile-polish/`; native visual appearance still requires the owner's Expo Go reload/device check.

Final validation for this update: `npm test` (17 checks / 500 matches), `npm run lint`, app and Worker typechecks, and both iOS/Android Hermes exports passed. The final phone layouts were visually checked at 375×667 and 390×844, and desktop at 1024×900; selection at the end of a scrolled hand and Jack suit declaration were exercised through the UI.

## Reference-rule corrections — November 25, 2026

Corrected next-round starter selection, the all-cross-502 lowest-total exception, and the literal opening-card/bottom-of-deck procedure. Twenty engine checks passed, including 500 complete matches / 91,405 turns. A full 251-turn local multiplayer match passed, including minimum-round-point starter assertions, private hands, version conflicts, history, rematch, host transfer and closure. App lint, app typecheck and Worker typecheck passed. See `RULES_AUDIT.md` for exact behavior and reference ambiguities.

The corrected engine was deployed to the existing Cloudflare Worker (version `33638fc7-3736-4da3-a4ce-cc04b2f46545`). iOS and Android Hermes bundles exported successfully to `output/reference-rules-native/`. Start a fresh match after reloading Expo Go to exercise the updated rules from the first deal. Existing completed history is not rewritten.

Live post-deployment smoke test passed with two isolated diagnostic identities: authentication, private hands, WebSocket updates, a legal move, result receipt and Firebase write/read-back. Personal user history was not modified.

## Table-card finishing — November 25, 2026

Mobile draw/discard piles now use upright cards with pixel-aligned pile positions and offset under-cards. Native card flights keep their size and orientation while moving, with temporary iOS rasterization / Android hardware textures confined to the mounted flight view. This removes the remaining table-card rotation and rescaling that could produce rough edges; web keeps its tilted presentation. Physical iPhone appearance needs confirmation after reload. No rules or server changes.

Validation: Expo lint and TypeScript passed; iOS and Android bundles exported successfully to `output/table-card-finish-native/`. Verified the installed iOS renderer rasterizes at the device display scale.
