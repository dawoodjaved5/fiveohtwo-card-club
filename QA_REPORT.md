# Submission verification — 16 December 2026

- Restored the source from the existing GitHub repository.
- Added both group members and registration numbers to README.
- Converted the submission to one human against computer opponents, following the instructor’s single-player requirement. Removed online routes and server source.
- Removed unexpected obfuscated remote-code launch hooks from startup, lint configuration and editor tasks. Those payload files were not executed during restoration. Previous execution outside this session cannot be ruled out by this repository review.
- Restored environment-file exclusions and recovered the local Firebase web configuration using the authenticated Firebase CLI; no service-account credentials were added.
- Updated four transitive dependencies; npm audit reported zero vulnerabilities.
- Lint and TypeScript passed.
- All 20 engine checks passed, including 500 seeded complete matches and 91,405 simulated turns.
- iOS Hermes bundle export passed.
- Live Firebase verification passed: anonymous authentication, own-history read, denial of unrelated-user reads, and a completed simulated match written/read in a separate diagnostic account. This is separate from the player’s device history.
- Opened the restored app on the actual iPhone via Expo Go and iPhone Mirroring. Checked solo-table layout, legal Jack selection/suit declaration, bot response, a natural 7♥ round finish and displayed scoring. Four native screenshots are included.
- Final native gameplay video will be recorded and uploaded by the owner. It is not included yet.

These checks are evidence of the behavior exercised, not a guarantee of a particular rubric score or exhaustive device coverage.
