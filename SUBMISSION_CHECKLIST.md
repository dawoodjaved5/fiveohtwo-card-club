# Submission and demonstration

Presentation dates supplied by the instructor: **December 1 and December 3, 2026**, in class, roll-number order.

## Required before handing in

- [ ] Run on your actual Android/iOS device using the same build you will bring to class. Keep a charged device and working offline solo mode.
- [ ] Connect Firebase using `FIREBASE_SETUP.md`, finish a match, inspect its Firestore document, and demonstrate the history screen. Only then mark bonus implemented YES.
- [ ] If demonstrating online rooms, deploy the functions and test with two independent devices/accounts. Check reconnect, stale moves, penalties and a completed result.
- [ ] Submit the complete source and a GitHub URL to GCR. If the repo is private, give the instructor access or make it public after reviewing the contents.
- [ ] Include screenshots and a screen recording from the actual native build. Browser-preview captures in `submission/` are supplemental UI evidence, not a native-device test.
- [ ] Print the original supplied evaluation rubric. Fill names, registration numbers, selected game (**502**), GitHub submission YES/NO and honest self-assessment scores. Leave instructor marks/signature/comments blank. The rubric is 100 base marks plus 10 bonus.
- [ ] Read every project file using `VIVA_GUIDE.md` and explain it in your own words.

## Make a shareable Android APK with EAS

```sh
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview
```

Set the `EXPO_PUBLIC_FIREBASE_*` values for the EAS build environment if you need online features in the APK. They are substituted at bundle/build time; changing only a device setting cannot change the bundle. EAS account, project linking, credentials and any billable build approval belong to the owner. No generated `ios/` or `android/` directory needs manual editing.

## Suggested 90-second recording

1. Show the original home design, your player name and table size selection.
2. Deal a solo table. Point out active suit, turn cue, legal-card highlights and opponent counts.
3. Play a legal card; draw once and show the turn passing immediately.
4. Show a special-card attack/response during natural gameplay. Do not fake a live cloud success.
5. Open the scoreboard and move log; return to play.
6. Open rules from the table menu, return, then demonstrate automatic resume.
7. Show a completed round and its penalties. Continue into the next round or show a completed match and replay.
8. Open history. If configured, show the synced result and the corresponding Firebase document.
9. Show `package.json` with `lottie-react-native`; explain the victory animation in `src/components/Celebration.tsx`.

## Test notes

Actual native screenshots, device recordings, live cloud verification and print/self-assessment details must reflect what you personally ran. The project intentionally contains no fabricated history or pre-awarded evaluation marks.

## Updated local multiplayer demo

The owner chose to keep production rooms disabled because Cloud Functions requires Blaze. Run `npm run rooms:emulators` and `npm run web:rooms` in separate terminals for the verified local-room demonstration. Use `localhost:8085` and `127.0.0.1:8085` as independent users. Do not call this an internet-hosted multiplayer deployment. Production Firebase score history was independently verified and does not require the room deployment.
