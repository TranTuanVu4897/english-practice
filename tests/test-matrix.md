# EnglishPractice test matrix

Scope: independent verification of the first implementation, against the implementation plan dated 2026-12-21.

| Area | Acceptance cases | Evidence required |
|---|---|---|
| Answer grading | Case/whitespace/Unicode/apostrophe normalization; declared aliases only; plural and suffix preservation | Executed domain tests |
| Spelling masks | Five levels; short word fallback; spaces and hyphens preserved; no level-five length leak | Executed domain tests and UI inspection |
| Adaptive learning | Recognition/spelling separation; independent first-try success; hint/self-report/retry exclusion; cross-session promotion; bounded levels; demotion and review | Executed domain tests |
| Progress integrity | Duplicate event deduplication; multiple learners and words; immutable input | Executed domain tests |
| Import | Malformed JSON, schema version, required fields, duplicate IDs, unsafe image paths; repeated import; revision conflicts | Executed domain tests |
| Study selection | Archived exclusion; learner-specific due state; bounded unique selection; due/weak/new inclusion | Executed domain tests |
| Core user flows | Flashcard flip, UK/US control, spelling feedback and hints, touch matching, CRUD, import/export, learner switch and persistence | Browser E2E or documented manual smoke |
| Supabase | Family isolation; child privileges; no direct mastery writes; server grading; idempotent transactional attempt | SQL policy review and live/local DB tests if configured |
| PDF tooling | Candidate provenance, schema validation, crop/review, invalid coordinates and paths, packaging, repeatability | Executed converter tests when tooling exists |
| Release | Typecheck, unit tests, production build, HTTP response | Captured command outcomes |

Environment limitations must be stated explicitly. Static SQL review is not a substitute for running RLS tests against a database. Desktop browser checks do not establish iOS/Android device compatibility or pronunciation accuracy.
