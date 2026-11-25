# Rules and mobile readability review — November 25, 2026

Reference: https://502-game.vercel.app/rules, checked November 25, 2026.

The reported drawn-Jack behavior is correct. Drawing ends the turn immediately; being wild does not grant an extra play after drawing. On the player's next normal turn, the Jack can be played and a suit declared. Pending penalties still take priority over wild cards. The app's rules text and draw-button subtitle now state this explicitly.

No engine or online-server rules were changed in this update. Both solo and Cloudflare rooms continue using the same `src/game/gameEngine.ts` and `src/game/rules.ts`.

## Verification

The engine suite passes 17 checks, including 500 seeded complete matches (87,547 turns):

| Area | Evidence |
| --- | --- |
| Setup | Unique 52-card deck, seven cards at every table size, neutral opening. |
| Turn validation | Single-card play, ownership, suit/rank matching, out-of-turn rejection, no input mutation. |
| Reported Jack case | Force a Jack to be drawn; immediate play is rejected; after the opponent's turn, the same Jack is accepted and declares a new suit. |
| Penalty precedence | Jacks and 7♥ are actually present in the affected hand and rejected under each attack; the matching response succeeds. |
| Special cards | Jack suit declaration, stacked twos, five-card Ace passing, answerable skips, no reverse effect. |
| End of round | Instant finish, remaining-hand scoring, final-card penalties before scoring, protected winner. |
| Match flow | Elimination, next-round starter, eliminated seats skipped, final winner and replay. |
| Card conservation | Deck recycling preserves the top discard and never invents or duplicates a card, including across 500 complete matches. |

Run `npm test` to repeat. These checks validate the engine used by both game modes; they do not claim to exhaust every possible 52-card state.

## Interface changes

- Opponent cards and points sit beside the avatar instead of below it over the branding.
- Gold playable borders are 3 points wide; PLAY/READY labels and a small lift provide additional cues. Unavailable cards are muted during your turn.
- Phone hand spacing increases to 64 points between card origins, with horizontal scrolling rather than compressing large hands. Phone cards stay upright to reduce jagged transformed edges.
- Turn instructions use a larger, contrasting panel. Hand count and current score are easier to read.
- Play and Draw remain in a bottom action bar. Draw explains that it ends the turn; the play button explains selection and suit choice.
- Flight origins use the measured hand position so the larger instruction panel does not offset draw/play animations.

Phone-sized browser checks cover 375×667 and 390×844 with six seats, selection, horizontal scrolling, Jack suit choice, and fixed action controls. Desktop is also checked. Screenshots are in `submission/mobile-polish/`. Browser captures are not physical-device screenshots; the phone should be reloaded in Expo Go for native visual confirmation.
