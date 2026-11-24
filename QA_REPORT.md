# Verification record

Checked November 24, 2026.

## Automated game checks

`npm test`: **14 checks passed**, including 500 reproducible complete matches at 2–6 players, with **87,547 simulated turns**. After every action the tests verify exactly 52 unique cards remain across hands, deck and discards. Fixed cases cover scoring, neutral openers, invalid actions, drawing, Jack declarations, 2 stacks, Ace attacks, answerable skips, instant finishes, final-card penalties, elimination, discard recycling and damaged saved data.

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

This verifies the implementation locally. **No production Firebase project has been configured or deployed yet.**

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

The browser’s viewport override did not change its actual 390 × 844 surface, so smaller-device screenshots are not claimed. The source includes wrapping layouts, horizontal hands, scrollable pages/modals, and a smaller home wordmark below 360 pixels; those still need native device coverage.

## Owner verification still required

- Connect Firebase, deploy rules (and functions for rooms), then verify the cloud history bonus and online play on independent devices.
- Install/run on the actual native demo device; verify Lottie, safe areas, Android back navigation, background/resume and offline launch.
- Capture native screenshots and a screen recording using that build.
- Complete the rubric’s names, registration numbers and honest self-assessment. Instructor marks remain blank.
