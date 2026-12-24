# EnglishPractice QA report

## Four additional games — verification results

New authorized scope: listening/image choice, audio bingo, sorting by approved tags, and finding objects in curated scenes. The earlier 122-case section is retained as the five-game baseline. Current nine-game results are 187 passing cases, as detailed here.

Independent acceptance priorities for the new scope:

- An audio question remains unanswered until its own playback actually finishes. A fulfilled play promise or speech-start event is insufficient. Replay, accent changes and question changes invalidate old completion callbacks; unmount cancels owned audio. Missing voice, load/play failure or cancellation must not score, complete a session or earn a reward.
- Bingo counts a marked cell once, uses the correct row/column/diagonal rule, rejects invalid/duplicate selections and does not win an empty board. Audio delivery failures leave the target pending without penalizing the learner.
- Sorting accepts any reviewed tag on a multi-tag word, preserves parent tags through import/export/storage/cloud validation and excludes untagged or archived words. Unit/course names do not imply a category.
- A hunt target is bound to a reviewed scene hotspot and eligible selected vocabulary; unrelated unit words, absent hotspots and invisible answer hints are excluded. Touch targets and keyboard actions must identify the same object.
- All four are tagged practice evidence, leave existing mastery/due dates unchanged and award completion at most once per learner/session. Unit filtering and incomplete resources should give a clear alternate action.

The test agent owns `tests/new-modes-integration.test.ts` and `tests/pronunciation.test.ts`; production helpers and their pure tests belong to the developer agent. The coordinating agent performed browser interactions through CUA on isolated origin 5174; no standalone Playwright execution was used for this update.

Current independent CLI results for the nine-game implementation: **187/187 Vitest cases passed across ten suites**, with both private source-package paths set so all four real-package checks ran; TypeScript passed. Fourteen independently owned new-mode integration tests cover all four practice-mode metadata/storage/cloud roundtrips, reward deduplication, custom/multi-tag preservation, explicit-empty tag overrides, bingo progression and selected-unit scene eligibility. Eleven independently owned pronunciation tests all pass.

Three source-review findings were fixed and rechecked: disposed players no longer start playback; native voice-enumeration failure makes canPlay return false instead of throwing; listening/Bingo rounds now wait for every choice image to load and block both visible controls and answer handlers if any image fails. The image gate also received the manual broken-image check recorded below.

Audio-controller tests verify that a fulfilled play promise does not unlock answers, completion is specific to the current item/accent/generation, replay/cancellation invalidates old callbacks, foreign accents are not substituted, failures and watchdog timeout do not become ready, and disposal suppresses notifications and future playback. These tests use injected fake audio events/timers; they do not establish audible pronunciation quality. Browser observations below were supplied by the coordinating agent and are not automated test results from the child test agent.

Coordinating-agent CUA observations for the four additions, on isolated origin 5174:

- All nine game cards appeared. The starting test context retained its 190 vocabulary items and two earlier rewards.
- Listening with unavailable UK voice showed a resource message and kept choices disabled without creating an attempt. US playback kept choices locked while playing and enabled them only after the completion message. A double-activated wrong choice produced one outcome; the right image was then accepted. Positive playback was observed; linguistic pronunciation quality was not audited.
- A selected accent reset between listening questions. The UI owner moved it to shared StudyGames state; root rechecked that the next question kept en-US and that its choices were locked until its own playback finished. The finding is resolved.
- Sorting table rejected body and accepted school. Completing five questions added one reward (three total in the test context).
- Hunt start was disabled for Unit 2 without matching scene objects. Unit 1 produced only its two eligible targets (table and picture), not all four scene nouns. A wrong clock choice was followed by a correct table choice; Space activated picture. Completion added one reward (four total).
- In the emulated 360 px hunt layout, document client/scroll widths were both 345 px. Hotspots measured 78–142 px wide and 80–98 px high. At 768 and 1366 px the root observed no overflow and retained feedback. These are browser viewport observations, not physical-device tests.
- Bingo's explicit text mode used a 3×3 board, guarded a repeated wrong-cell activation and reached a winning line after five marked cells. Double-activating the reward produced only one additional reward (five total).

The test agent independently viewed the generated cozy-room image: clock, framed picture, chair and table are distinct, with no printed vocabulary answers. Normalized hotspot regions enclose those four intended objects with gaps. This illustration review and the pure geometry checks do not replace browser hit-testing observations above.

A manual save/reload check found the vocabulary success message could precede durable commit. Vocabulary save/archive/import now await storage before success/modal closure. Independent source review found a follow-up stale-workspace race, fixed with a synchronous commit ref guard, app-wide inert/busy shield and functional merge into current state. Library submit has an immediate guard; edit/import/modal-close controls are disabled during commit. Root's CUA immediate-reload recheck retained both QA words and their food/home tags after the committed notice and modal closure. Pending and committed messages are distinct. Source review confirms the guards; it is not a full automated React concurrency test.

One further sequential data-loss risk was reported: applying an old import preview after editing vocabulary could discard the later edit. Import decoding now captures its vocabulary baseline, checks it against the latest items ref after decoding, and uses a generation token to ignore old requests. Confirmation rejects a changed baseline, discards the preview and requires a fresh file review without writing. Root manually verified this through CUA: create a one-word JSON preview, archive an existing QA word, then confirm the old preview. The application rejected it with a stale-data notice, preserved the archive and did not add the preview word. Reselecting the same file created a fresh preview; confirmation then succeeded and still preserved the archive. The finding is resolved by source review and this manual reproduction, not by an automated React concurrency suite.

Root's final broken-image CUA check used a two-choice listening unit with one unavailable image. An alert appeared and every answer stayed disabled even after US playback finished; the reward count remained five. This supplements the source-level image gate review. The main user origin at port 5173 remained untouched by these test interactions.

Final independent and coordinating-agent reruns after the persistence/preview guards: **187 passed across ten suites**, with all four actual package cases executed. The coordinating agent ran the production build successfully and opened the nine-game preview at port 5173, observing 198 vocabulary items and the existing progress report (7 attempts across 2 days); QA interactions remained on isolated port 5174. No remaining critical issue was found in the reviewed source. Physical device behavior, detailed pronunciation quality and real Supabase authorization/concurrency remain outside this verification.

Status: latest nine-game CLI verification passed 187 Vitest cases and TypeScript within the limitations below. Browser/build observations are recorded by implementation stage. The earlier converter pass had 20 Python cases. Storage tests were supplied by the coordinating agent; independent QA added preservation and pronunciation integration tests.

## Scope

Independent checks against the implementation plan, covering answer grading, spelling masks, adaptive progress, learner isolation, import integrity, the three study modes, CRUD and Supabase authorization boundaries. The test matrix is in `tests/test-matrix.md`.

## Environment

- Windows, Node.js v24.19.0.
- Docker CLI exists, but the Docker Desktop Linux daemon is unavailable (`dockerDesktopLinuxEngine` pipe not found).
- `psql` is not available on PATH.
- No Supabase test project has been configured for this verification. Database policy review will be distinguished from executed authorization tests.

## Results

| Check | Command/evidence | Current result |
|---|---|---|
| PDF tooling and profiles | Bundled Python: `-m unittest discover -s tests -p 'test_*.py' -v` | 20 passed: original 15 plus page-profile selection/override, incompatible inputs and the two-course/15-Unit mapping. Includes synthetic PDF rendering, cropping, approved-only packaging and coverage. |
| Domain regressions, no installed dependencies | `node --test --test-isolation=none tests/domain.native.test.mjs` | 10 passed after development fixes |
| Complete current Vitest suite | Set `QA_SOURCE_PACKAGE=.scratch/source-package-20261222/import.json` and `QA_SOURCE_ZIP=.scratch/source-package-20261222/vocabulary-package.zip`, then run Vitest with `--exclude '**/*.mjs' --config tests/vitest.sandbox.config.mts --configLoader native` | 187 passed across ten suites, including all four actual source-package checks, storage, nine-game logic, independent preservation and pronunciation tests. |
| Prepared browser regression script | `node --check tests/browser-smoke.mjs` | Syntax passed. Updated seven-scenario script targets current five-game setup and IndexedDB; not executed for this UX update. Browser interactions used CUA only, as recorded below. |
| Typecheck | `node node_modules/typescript/bin/tsc --noEmit` | Passed after fixing nullable `cloud` in sign-out callback. |
| Production build | Root-executed `tsc --noEmit` plus `vite build` | Passed after the IndexedDB integration and actual school source integration. Output includes 190 school images. |
| HTTP preview smoke | GET `http://127.0.0.1:5173/`, manifest, production CSS/JavaScript, JSZip vendor script, school JSON and source JPEG | All returned 200 with expected content types; HTML contains the root mount and 190 school image files are present. This does not establish successful browser execution. |
| Manual browser checks by coordinating/root agent | CUA at localhost:5173 | Home rendered; flashcard revealed apple/meaning/IPA; missing-letter spelling accepted; Mây report had 1 attempt while Minh had 0; mobile viewport 375px had no horizontal overflow; apple matching advanced 1/4; a QA word persisted after reload and was archived. These are observed manual checks, not seven passed automated scenarios. |
| Current source-PDF package integration | `tests/source-package.test.ts` with `QA_SOURCE_PACKAGE` / `QA_SOURCE_ZIP` | All four passed: 190 approved rows, two courses/15 Units, source pages and images, idempotent resolved-image import, web ZIP preflight and actual CRC-checked decoding of the 2,616,443-byte archive. |

## Findings sent to development

| Severity | Finding | Reproducer/status |
|---|---|---|
| High, fixed | Cross-document import can overwrite an unrelated item by supplied `id` | IDs now namespace the document/external identity; native regression passes. |
| High, fixed | Duplicate source item identity bypasses validation when supplied IDs differ | Duplicate source identities rejected; native regression passes. |
| Medium, fixed | One-letter spelling prompt can reveal the entire answer | Generic fallback hides a letter for every seeded level; native regression passes. |
| Medium, fixed | Same-session repeated success advances review interval to 30 days | Review interval advances once per session; native regression passes. |
| High, fixed | Reimport can overwrite parent edits without a conflict stage | Parent-edit flag and imported-content baseline trigger conflict rejection; both regression tests pass. |
| Medium, fix present | Converter relative image paths are silently discarded by initial web JSON import | Web ZIP import now resolves relative PNG/JPEG images to data URLs. Browser execution remains blocked. |
| Medium, fixed | Explicit pending/rejected review status is ignored by initial JSON import | Non-approved rows are skipped; regression passes. Converter publishes approved rows only. |
| Low, fixed | Python boolean accepted as schema version 1 | `True == 1`; root added strict integer type check, regression passes. |
| Medium, fixed | ZIP central-directory disk-start field ignored | Set entry disk-start at central offset +34 to 1 with single-disk EOCD: initially accepted. Development added validation; archive regression now passes. |
| Medium, fixed | ZIP local and central sizes could disagree | Change local compressed/expanded sizes with descriptor flag unset: initially accepted. Development now compares CRC/sizes for ordinary entries; archive regression passes. |
| Medium, fixed | Matching duplicate words/aliases across courses created ambiguous answers | Added `selectMatchingItems` that removes overlapping normalized terms/aliases; three new regressions pass, including FF/OD chair and colour/color. |

Full domain coverage also verifies export/import preserves source identity, aliases reject blank answers, changed source revisions preserve IDs, archived entries retain identity, selection excludes archived entries, and recognition/spelling progress stays separate. The ten dependency-free Node tests overlap part of the 43-test domain suite; do not add them as ten unique extra behaviors.

## Source content review

The test agent independently inspected all five contact sheets showing 190 label/image pairs. Crops align with their displayed labels and no outside vocabulary captions are retained. The very similar open/closed window crops were checked against PDF page 14 and are correctly distinct source images. Some original pictures naturally contain text (for example a newspaper or email screenshot); these are part of the illustration, not detached vocabulary captions. This visual inspection supports label/image pairing; it is not a measured OCR accuracy rate.

All 190 source items have empty IPA/audio fields, consistent with the PDF lacking these resources. No pronunciation data was fabricated or marked as verified. The school-pack upgrade tests confirm 70 Family and Friends entries plus 120 Oxford Discover entries, 15 Units, local image files, duplicate-free installation, and preservation of parent edits, archived entries, revisions, alternate local IDs and unrelated custom vocabulary.

UI source review identified double submission during success delay, extra characters ignored in missing-letter answers, matching retries counted as first tries, deterministic matching order, manual difficulty changes clearing evidence, and image-based exercises accepting entries with no image. Development implemented guards and eligibility fixes. These changes have passed type checking; browser scenarios remain prepared but have not run in this child's environment.

## Backend scope review

The initial `cloud.ts` saves and loads a parent-owned JSON workspace snapshot. This is not an executed demonstration of the planned event-based transactional backend, server-side grading or a restricted child login. Concurrent snapshots can overwrite each other. Multi-device safety and learner role boundaries must not be claimed from local learner separation tests.

Static review of `supabase/schema.sql`: RLS is enabled on `parent_workspaces`; anon privileges are revoked; SELECT/INSERT/UPDATE/DELETE policies restrict `owner_id` to `auth.uid()`; UPDATE includes both USING and WITH CHECK. `owner_id` is the primary key and references `auth.users`. This supports the intended parent-owned backup pilot on paper. It has not been applied or tested against a database, and is not the normalized family/learner event schema from the full plan.

## Limitations

Real iOS/Android touch, PWA installation and voice playback require device verification. Browser speech availability does not establish IPA/audio linguistic accuracy. No production deployment or real family data is used in this test pass.

Historically, Chrome/Edge standalone automation exited during startup and a dedicated workspace profile did not produce a result before the bounded attempt was stopped. At that earlier point CUA had no browser DOM surfaces and IAB was unavailable. These capability observations are historical: CUA subsequently worked for the coordinating agent's current five-game checks below. No encryption, browser security or system permission settings were changed.

## Approved five-game UX update

Acceptance criteria are in `tests/game-ux-acceptance.md`. The requested games are flashcard, spelling, image matching, word arrangement and word/image memory pairs. Browser interactions for this update use CUA only; the standalone browser script was not executed for this update. Earlier browser observations above describe the previous three-game UI and do not establish acceptance of the new UI.

Independent verification after the new UI and domain integration:

- `node node_modules/typescript/bin/tsc --noEmit`: passed.
- Full Vitest run with `--exclude '**/*.mjs' --config tests/vitest.sandbox.config.mts --configLoader native` and both private-source environment paths: **122 passed across seven suites**, with the four actual source-package checks executed.
- The new developer-owned game logic suite has 32 cases, including two image-collision checks. The test agent independently added three integration cases in `tests/game-integration.test.ts`: old skills/events/custom words remain intact after practice; durable storage reload retains practice metadata and one reward; cloud validation preserves reward ownership and archived custom-word revision.
- Source review confirms memory state locking, duplicate-card protection, unmount timer cleanup, explicit completion and an empty-board guard. These are source/unit findings, not observed touch/keyboard browser results.

The UI owner resolved three source-review findings: automatic spelling level is frozen for the current item; interactive letter/builder targets are at least 48 px wide and 50 px high; memory events include the number of deck cards as choiceCount. Additional ref guards prevent double advancement and duplicate wrong-image clicks. This was verified by source inspection, not a React DOM regression test.

Root-observed CUA checks on the new UI use an isolated local origin at port 5174, leaving the user's existing origin at 5173 intact. Root arranged classroom (including repeated s/o tokens), double-activated Check with one outcome, skipped four further questions, and observed five practice events with mastery unchanged. One completion reward survived reload. These are manual observations reported by the coordinating agent; standalone Playwright was not executed for this UX update. Remaining viewport/game/device observations will be recorded separately as supplied.

Further root-observed memory checks: three pairs started; a correct pair advanced to 1/3; a wrong pair locked all cards and offered an explicit flip-back action; retry advanced to 2/3; Enter/Space activated the last pair and reached 3/3. Resizing preserved the completed board. No horizontal overflow was observed at the following viewport/document widths:

| Emulated viewport | Document client width | Document scroll width |
|---|---:|---:|
| 360 × 800 | 360 | 360 |
| 768 × 1024 | 768 | 768 |
| 1024 × 768 | 1009 | 1009 |
| 1366 × 768 | 1351 | 1351 |

Double-activating the memory reward did not duplicate the completion award (two total rewards: builder plus memory), but the second click reached a newly displayed summary action and opened setup. The UI owner added a 500 ms summary-action guard. Root verified the fix: five builder skips for Minh, then double-activating the last skip left the completion heading visible with summary actions initially disabled and exactly one reward. The click-through finding is resolved; it was not reward duplication.

Final additional root-observed CUA results at isolated origin 5174:

- Flashcard revealed classroom and its meaning. UK and US details both explicitly reported missing IPA; sound-off disabled playback. Self-report advanced to 2/5.
- Matching showed table with three images. Double-activating the wrong image disabled it once; selecting the right image then succeeded.
- At an emulated 360 px phone viewport, letter targets measured 48 px and scroll/client width both measured 345 px with the scrollbar. Choosing t completed table; double-activating Check produced one outcome. The next computer question accepted keyboard o plus Enter. Manual level 5 showed wrong-answer feedback before accepting table plus Enter.
- Learner isolation showed Minh's garden at zero while Mây had two completions, before Minh's own test completion added one reward.
- Browser error list was empty. Viewport/keyboard checks are emulated browser observations, not real phone/tablet tests.
- Restarting the stale preview at main origin 5173 and reloading showed five game cards while preserving the existing 198 vocabulary items and one preexisting attempt. Test interactions stayed on isolated origin 5174.

The coordinating agent reports the final production build passed. No prepared standalone scenario is counted as passed merely because its syntax check passed.

## Final persistence update

Workspace writes use IndexedDB instead of localStorage so image-heavy ZIP imports do not depend on localStorage quota. Twelve tests verify migration only deletes the old copy after a successful commit, read failures do not overwrite existing data, invalid data is preserved for recovery, queued writes keep order, failed writes propagate and later saves recover, snapshots do not retain mutable references, and a large image payload reaches the adapter. These are persistence coordinator tests using an in-memory adapter. The UI waits for storage to load and reports success only after the transaction promise resolves. Current CUA reward-reload observations supplement those adapter tests; they do not constitute full quota/failure integration testing in browser IndexedDB. The standalone script now reads IndexedDB and uses current selectors; it remains prepared, syntax checked and unexecuted for this update.
