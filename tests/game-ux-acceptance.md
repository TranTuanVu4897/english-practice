# Game UX acceptance checks

Scope: the approved first wave in `docs/ke-hoach-tro-choi-than-thien-tre-em.md`: flashcard, spelling, matching, word arrangement, and word/image memory pairs. This checklist is not a statement that browser checks passed.

Browser interactions for this agent must use the documented CUA browser APIs. Do not execute the standalone Playwright smoke script in this session. If CUA has no browser surface, report that limitation and distinguish source/unit verification from observed UI behavior. Use a dedicated isolated test app context where supported; do not reset or edit real learner data.

## Fixture and preservation

- Keep two test learners with distinct progress; retain the 190 school items and a parent-created word.
- Include repeated letters (`apple`, `letter`), spaces (`school bag`), apostrophe/hyphen cases, a longer phrase and entries with missing images.
- Include duplicate terms and aliases from different courses; no matching round may offer two equally correct answers.
- Snapshot the full old learner skill state, old attempts, custom edits and archive state before playing either new practice game.
- After practice, compare the entire preexisting skill map including level, streak, dueAt, interval, session evidence and counters. Practice may append a tagged engagement event but must not change that map.

## Per-mode checks

| Mode | Actions | Expected observation |
|---|---|---|
| Flashcard | Flip with click, tap and Enter/Space; toggle pronunciation details | Large clear picture/text; no hover requirement; unavailable IPA/audio honestly labelled; self-rating does not create independent spelling mastery |
| Spelling, assisted | Tap suggested letters into individual blank positions; delete one; try wrong then correct | Correct slot order, explicit retry feedback, evidence retains hint/first-attempt status |
| Spelling, independent | Enter the full word using keyboard; double-activate submit; then press Next | One answered question produces one committed event; no skipped question, duplicate completion or delayed navigation |
| Matching | Select a word and then one of 2–3 images; select wrong then correct | No dragging required; retry is not first-try evidence; duplicate terms/aliases excluded; inferred last pair does not inflate mastery |
| Word arrangement | Choose repeated tokens, return a placed token, fill again and check | Distinct duplicate-token IDs; every token can be used once; no lost letters, changing identity or impossible slot state |
| Phrase arrangement | Play a long phrase | Uses word blocks rather than dozens of tiny letters; fixed separators do not become misleading answers |
| Memory pairs | Flip a word and its image | Matched pair remains open and cannot be awarded twice; same-type cards are not a pair |
| Memory lock | Flip a mismatch, immediately try a third card and double-click either exposed card | Third input is locked while the mismatch is visible; same-card click cannot produce a match or second event |
| Memory lifecycle | During mismatch delay change learner or mode, or leave the session | Prior timer does not close cards or mutate/reward the new learner/session |
| Empty content | Choose a unit with no eligible images or too few unique pairs | Helpful next action; no crash, undefined word, broken board or false completion reward |

## Progress, rewards and navigation

| Case | Expected result |
|---|---|
| Complete a practice session with hints and errors | Practice event identifies game/support; reward for completion is separate from mastery |
| Activate completion twice, rerender, revisit result and reload | At most one reward for that learner/session |
| Complete the same game in a different session | New legitimate completion can earn a reward |
| Switch learner on the result page | No reward transferred; other learner's old progress remains unchanged |
| Resize or rotate while arranging/flipping | Same session and chosen cards/tokens remain; device choice does not increase difficulty |
| Reload after durable saved indication | Old and newly committed data, custom vocabulary and rewards preserved without duplicate events |
| Storage write error | UI distinguishes unsaved/error from saved; no false durable-save claim or old-data replacement |

## Layout and controls

For each of the five modes inspect widths 360, 768 and 1366 CSS px. Include portrait and landscape for touch layouts. Report viewport emulation separately from real-device testing.

- No horizontal overflow, clipped primary action or long phrase escaping the board.
- Main instructional text targets 18–22 px and primary touch targets 48–56 px; measure actual rectangles before claiming the targets met.
- Every interaction works by tap/click and a keyboard equivalent. Tab order and focus ring are visible; Enter/Space activates a card/button once.
- Color alone does not communicate correct/wrong/selected state. Reduced-motion preference keeps the game usable.
- The spelling input and submission action remain reachable with the mobile keyboard open. Desktop viewport emulation cannot prove this real-device behavior.
- Sound/effect controls do not change system volume, and unavailable sound is not graded as the child's error.

## Evidence recording

Record the tested revision, browser surface, width, game, action, observed result and any retained screenshot path. A successful build or unit suite is not evidence of visual/touch accessibility. Existing production database RLS, real iOS/Android installation and cross-device synchronization remain separate unverified areas unless explicitly tested.
