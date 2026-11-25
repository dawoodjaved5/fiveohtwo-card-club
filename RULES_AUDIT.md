# Reference rules alignment — November 25, 2026

Sources checked: [full rules](https://502-game.vercel.app/rules), [FAQ](https://502-game.vercel.app/faq), and [standard versus optional house rules](https://502-game.vercel.app/house-rules).

Solo and Cloudflare rooms use the same `src/game/gameEngine.ts` and `src/game/rules.ts`. The remaining three gameplay differences identified in the audit have been corrected:

1. **Next starter:** the eligible player with the fewest points added in the previous round starts. This is not necessarily the 7♥ round winner and is not the player with the lowest accumulated total. The round-end screen names the next starter.
2. **All players reach 502:** the lowest total among players still in the match wins. This specific tie-break takes precedence over ordinary round-winner protection. Previously eliminated players cannot re-enter. Round history still records who actually won the round, even when someone else wins the match.
3. **Opening pile:** dealing, opening and drawing use the same top end of the shuffled deck. Rejected 2/J/A/7♥ openers are moved to the bottom in order until a neutral opener is exposed.

The reference prose is inconsistent about the next starter and winner protection. The FAQ explicitly says fewest round points (normally the winner); the standard house-rules summary repeats the all-cross lowest-total exception. These more specific statements determine the implementation above.

Drawing still ends the turn immediately, including when the new card is a Jack. A Jack can be played on the next normal turn; pending attacks must first be answered with their matching type or accepted. No optional play-after-draw, stacking Aces, reverse cards, multiple-card drops or alternative point limits were added.

## Verification

`npm test` passes 20 checks, including 500 complete seeded matches and 91,405 simulated turns. New cases specifically verify:

- All rejected opener types, their bottom-of-deck order, the exact seven-card deals, the first subsequent draw, and preservation of all 52 unique cards.
- A 7♥ winner taking 100 points while a different player takes 5 and starts next, despite that player's higher accumulated score.
- A 7♥ round winner finishing on 590 while another remaining player finishes on 520 and wins the match. A previously eliminated lower-scoring player stays eliminated.

Existing cases cover drawn Jacks, special-card responses, final-card penalties, ordinary winner protection, elimination, deck recycling, turn legality, saved-state validation and motion derived from confirmed moves. The stress suite now advances rounds through the same `next` action as the app.

The local Cloudflare integration suite completes a full match and checks that each new round's starter belonged to the preceding round's minimum-point eligible players. Privacy, concurrency, readiness, history, rematch, host transfer and forfeits are also checked.

## Cases the reference does not fully specify

- Equal minimum round penalties prefer the round winner if tied, then existing seat order. Equal all-cross minimum totals use the same deterministic preference. This only resolves cases for which the site does not identify a unique player.
- A very rare six-player deal can leave only special cards in the draw pile. The engine reshuffles and redeals rather than looping forever or exposing an illegal opener.
- Explicit online leaving forfeits a seat; disconnected players keep their seat; rooms expire after 24 hours. These remain separate room-management policies, not additional card effects.

The previous mobile readability changes remain in place. Their browser evidence is in `submission/mobile-polish/`; physical phone appearance is checked by reloading Expo Go.
