import { describe, expect, it } from "vitest";
import {
  normalizeAnswer,
  isCorrectAnswer,
  createInitialSkill,
  updateSkill,
  createSpellingMask,
  applyAttempt,
  emptyProgress,
  progressKey,
  parseImport,
  selectStudyItems,
  selectMatchingItems,
  type Attempt,
  type VocabularyItem,
} from "../src/lib/domain";

function item(overrides: Partial<VocabularyItem> = {}): VocabularyItem {
  return {
    id: "test-apple",
    term: "apple",
    meaningVi: "quả táo",
    course: "QA course",
    unit: "Unit 1",
    image: "/images/apple.svg",
    acceptedAnswers: [],
    ipaUk: "/ˈæp.əl/",
    ipaUs: "/ˈæp.əl/",
    ...overrides,
  };
}

let sequence = 0;
function attempt(overrides: Partial<Attempt> = {}): Attempt {
  sequence += 1;
  return {
    eventId: `qa-event-${sequence}`,
    learnerId: "qa-learner-a",
    itemId: "test-apple",
    skill: "spelling",
    sessionId: "session-a",
    correct: true,
    assisted: false,
    firstTry: true,
    at: "2026-12-21T12:00:00.000Z",
    ...overrides,
  };
}

describe("answer grading", () => {
  it("normalizes case and repeated surrounding whitespace", () => {
    expect(normalizeAnswer("  Ice   CREAM  ")).toBe("ice cream");
    expect(isCorrectAnswer("  APPLE ", item())).toBe(true);
  });

  it("normalizes canonical Unicode and typographic apostrophes", () => {
    expect(normalizeAnswer("cafe\u0301")).toBe(normalizeAnswer("café"));
    expect(isCorrectAnswer("LET’S PLAY", item({ term: "let's play" }))).toBe(true);
  });

  it("accepts only explicitly declared alternatives", () => {
    expect(isCorrectAnswer("color", item({ term: "colour", acceptedAnswers: ["color"] }))).toBe(true);
    expect(isCorrectAnswer("color", item({ term: "colour" }))).toBe(false);
    expect(isCorrectAnswer("sofa", item({ term: "couch" }))).toBe(false);
  });

  it("preserves grammatical endings rather than reducing to stems", () => {
    expect(isCorrectAnswer("drawer", item({ term: "drawers" }))).toBe(false);
    expect(isCorrectAnswer("play", item({ term: "played" }))).toBe(false);
    expect(isCorrectAnswer("apple", item({ term: "apples" }))).toBe(false);
  });

  it("does not accept empty or partial answers", () => {
    expect(isCorrectAnswer("", item())).toBe(false);
    expect(isCorrectAnswer("   ", item())).toBe(false);
    expect(isCorrectAnswer("appl", item())).toBe(false);
  });
});

describe("adaptive learning evidence", () => {
  it("does not promote from self-assessment/assisted answers", () => {
    let state = createInitialSkill();
    for (let index = 0; index < 5; index += 1) {
      state = updateSkill(state, attempt({ assisted: true, sessionId: `session-${index}` }));
    }
    expect(state.level).toBe(1);
    expect(state.intervalIndex).toBe(createInitialSkill().intervalIndex);
  });

  it("does not promote from retries after an incorrect first answer", () => {
    let state = createInitialSkill();
    for (let index = 0; index < 5; index += 1) {
      state = updateSkill(state, attempt({ firstTry: false, sessionId: `session-${index}` }));
    }
    expect(state.level).toBe(1);
    expect(state.intervalIndex).toBe(createInitialSkill().intervalIndex);
  });

  it("requires evidence in at least two sessions before promotion", () => {
    let state = createInitialSkill();
    for (let index = 0; index < 5; index += 1) state = updateSkill(state, attempt());
    expect(state.level).toBe(1);
    state = updateSkill(state, attempt({ sessionId: "session-b", at: "2026-12-22T12:00:00.000Z" }));
    expect(state.level).toBe(2);
  });

  it("advances spaced review at most once per session", () => {
    let state = updateSkill(createInitialSkill(), attempt());
    const dueAt = state.dueAt;
    for (let index = 0; index < 8; index += 1) state = updateSkill(state, attempt());
    expect(state.dueAt).toBe(dueAt);
    state = updateSkill(state, attempt({ sessionId: "session-b", at: "2026-12-22T12:00:00.000Z" }));
    expect(Date.parse(state.dueAt)).toBeGreaterThan(Date.parse(dueAt));
  });

  it("does not use inferred final matching pairs as independent evidence", () => {
    let state = createInitialSkill();
    for (let index = 0; index < 5; index += 1) {
      state = updateSkill(state, attempt({ skill: "recognition", inferred: true, sessionId: `session-${index}` }));
    }
    expect(state.level).toBe(1);
  });

  it("does not mutate a state already retained in history", () => {
    const before = createInitialSkill();
    const snapshot = structuredClone(before);
    updateSkill(before, attempt());
    expect(before).toEqual(snapshot);
  });

  it("keeps difficulty in bounds under long success and failure histories", () => {
    let state = createInitialSkill();
    for (let index = 0; index < 100; index += 1) {
      state = updateSkill(state, attempt({ sessionId: `session-${index}`, correct: true }));
    }
    expect(state.level).toBeLessThanOrEqual(5);
    for (let index = 0; index < 100; index += 1) {
      state = updateSkill(state, attempt({ sessionId: `fail-${index}`, correct: false }));
    }
    expect(state.level).toBeGreaterThanOrEqual(1);
  });
});

describe("spelling masks", () => {
  it("hides exactly one letter at the easiest level", () => {
    const mask = createSpellingMask("apple", 1, 2);
    expect(mask.hiddenIndices).toHaveLength(1);
    expect(mask.display.replace(/_/g, "").length).toBe(4);
  });

  it("provides increasingly independent prompts", () => {
    expect(createSpellingMask("apple", 2).hiddenIndices.length).toBeGreaterThan(1);
    expect(createSpellingMask("apple", 3).display).toBe("a____");
    expect(createSpellingMask("apple", 4).display).toBe("_____");
    expect(createSpellingMask("apple", 5).display).toBe("");
  });

  it("preserves phrase boundaries and punctuation at supported levels", () => {
    for (const level of [1, 2, 3, 4]) {
      const mask = createSpellingMask("ice-cream cone", level);
      expect(mask.display[3]).toBe("-");
      expect(mask.display[9]).toBe(" ");
      expect(mask.hiddenIndices).not.toContain(3);
      expect(mask.hiddenIndices).not.toContain(9);
    }
  });

  it("never generates a fully visible short-word answer at an exercise level", () => {
    for (const term of ["a", "I", "an", "at"]) {
      for (const level of [1, 2, 3, 4]) {
        for (const seed of [0, 1, 2]) {
          expect(createSpellingMask(term, level, seed).hiddenIndices.length, `${term} level ${level} seed ${seed}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("bounds difficulty even when caller requests outside supported range", () => {
    expect(createSpellingMask("apple", -10).level).toBe(1);
    expect(createSpellingMask("apple", 100).level).toBe(5);
  });
});

describe("progress integrity and isolation", () => {
  it("deduplicates an event retry without counting it twice", () => {
    const event = attempt();
    const once = applyAttempt(emptyProgress(), event);
    const twice = applyAttempt(once, event);
    expect(twice.attempts).toHaveLength(1);
    expect(twice.states).toEqual(once.states);
  });

  it("keeps recognition distinct from spelling", () => {
    const event = attempt({ skill: "recognition" });
    const result = applyAttempt(emptyProgress(), event);
    expect(result.states[progressKey(event.learnerId, event.itemId, "recognition")].correct).toBe(1);
    expect(result.states[progressKey(event.learnerId, event.itemId, "spelling")]).toBeUndefined();
  });

  it("keeps each learner's progress separate for the same word", () => {
    const result = applyAttempt(emptyProgress(), attempt({ learnerId: "learner-a" }));
    expect(result.states[progressKey("learner-a", "test-apple", "spelling")].correct).toBe(1);
    expect(result.states[progressKey("learner-b", "test-apple", "spelling")]).toBeUndefined();
  });

  it("keeps original progress immutable", () => {
    const original = emptyProgress();
    applyAttempt(original, attempt());
    expect(original).toEqual({ states: {}, attempts: [] });
  });

  it("demotes only after repeated independent failures", () => {
    const initial = { ...createInitialSkill(), level: 3 };
    const first = updateSkill(initial, attempt({ correct: false }));
    expect(first.level).toBe(3);
    const second = updateSkill(first, attempt({ correct: false }));
    expect(second.level).toBe(2);
  });

  it("promotes at most one difficulty level per session", () => {
    let state = createInitialSkill();
    state = updateSkill(state, attempt({ sessionId: "session-a" }));
    for (let index = 0; index < 20; index += 1) {
      state = updateSkill(state, attempt({ sessionId: "session-b" }));
    }
    expect(state.level).toBe(2);
  });
});

function importPackage(rows: unknown[]) {
  return { manifest: { schema_version: "1.0", source_document_id: "qa-pdf" }, vocabulary: rows };
}
function importRow(overrides: Record<string, unknown> = {}) {
  return { external_id: "apple-1", term: "apple", meaning_vi: "quả táo", course: "QA course", unit: "Unit 1", image_ref: "/images/apple.svg", accepted_answers: [], ...overrides };
}

describe("bulk import integrity", () => {
  it("rejects malformed or unsupported packages", () => {
    for (const invalid of [null, "[]", {}, { vocabulary: "apple" }, { manifest: { schema_version: "99" }, vocabulary: [] }]) {
      expect(() => parseImport(invalid)).toThrow();
    }
  });

  it("requires stable external IDs and nonempty words/meanings", () => {
    for (const invalid of [{ external_id: "" }, { term: "  " }, { meaning_vi: "" }, { accepted_answers: [123] }, { accepted_answers: [""] }, { accepted_answers: [" "] }]) {
      expect(() => parseImport(importPackage([importRow(invalid)]))).toThrow();
    }
  });

  it("rejects duplicate identities within one package", () => {
    expect(() => parseImport(importPackage([importRow(), importRow()]))).toThrow();
  });

  it("rejects duplicate source identities even when rows supply different database IDs", () => {
    expect(() => parseImport(importPackage([importRow({ id: "a" }), importRow({ id: "b" })]))).toThrow();
  });

  it("does not overwrite an unrelated source by reusing a supplied database ID", () => {
    const initial = parseImport(importPackage([importRow({ id: "same-id" })]));
    const otherSource = importPackage([importRow({ id: "same-id", term: "cat" })]);
    otherSource.manifest.source_document_id = "other-pdf";
    const result = parseImport(otherSource, initial.items);
    expect(result.items.find((entry) => entry.sourceDocumentId === "qa-pdf")?.term).toBe("apple");
    expect(result.items.find((entry) => entry.sourceDocumentId === "other-pdf")?.term).toBe("cat");
    expect(result.items).toHaveLength(2);
  });

  it("is idempotent when the exact same package is imported twice", () => {
    const pkg = importPackage([importRow()]);
    const first = parseImport(pkg);
    const second = parseImport(pkg, first.items);
    expect(second.added).toBe(0);
    expect(second.updated).toBe(0);
    expect(second.skipped).toBe(1);
    expect(second.items).toEqual(first.items);
  });

  it("refuses to overwrite an imported item subsequently edited by a parent", () => {
    const pkg = importPackage([importRow()]);
    const initial = parseImport(pkg);
    const edited = initial.items.map((entry) => ({ ...entry, meaningVi: "nghĩa do phụ huynh sửa" }));
    expect(() => parseImport(pkg, edited)).toThrow();
    expect(edited[0].meaningVi).toBe("nghĩa do phụ huynh sửa");
  });

  it("refuses to overwrite an explicitly parent-edited item", () => {
    const pkg = importPackage([importRow()]);
    const initial = parseImport(pkg);
    initial.items[0].parentEdited = true;
    initial.items[0].meaningVi = "nghĩa được phụ huynh thay đổi";
    expect(() => parseImport(pkg, initial.items)).toThrow();
  });

  it("roundtrips the app export envelope without duplicating or reassigning source items", () => {
    const initial = parseImport(importPackage([importRow()]));
    const exported = { schema_version: 1, items: initial.items };
    const result = parseImport(exported, initial.items);
    expect(result.added).toBe(0);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe(initial.items[0].id);
    expect(result.items[0].sourceDocumentId).toBe("qa-pdf");
    expect(result.items[0].externalId).toBe("apple-1");
  });

  it("skips explicitly pending and rejected candidates", () => {
    const result = parseImport(importPackage([
      importRow({ external_id: "approved", review_status: "approved" }),
      importRow({ external_id: "pending", review_status: "pending" }),
      importRow({ external_id: "rejected", review_status: "rejected" }),
    ]));
    expect(result.items).toHaveLength(1);
    expect(result.items[0].externalId).toBe("approved");
    expect(result.skipped).toBe(2);
  });

  it("updates a changed source revision while preserving the stable item ID", () => {
    const initial = parseImport(importPackage([importRow()]));
    const result = parseImport(importPackage([importRow({ meaning_vi: "một quả táo" })]), initial.items);
    expect(result.added).toBe(0);
    expect(result.updated).toBe(1);
    expect(result.items[0].id).toBe(initial.items[0].id);
    expect(result.items[0].revision).toBe((initial.items[0].revision ?? 1) + 1);
  });

  it("preserves unrelated words when importing an updated package", () => {
    const existing = [item({ id: "manual-word" })];
    const result = parseImport(importPackage([importRow()]), existing);
    expect(result.items.find((entry) => entry.id === "manual-word")).toEqual(existing[0]);
    expect(existing).toHaveLength(1);
  });

  it("does not treat archive state as an instruction to erase learning history", () => {
    const initial = parseImport(importPackage([importRow()]));
    const result = parseImport(importPackage([importRow({ archived: true })]), initial.items);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].archived).toBe(true);
    expect(result.items[0].id).toBe(initial.items[0].id);
  });

  it("sanitizes executable image URLs", () => {
    const result = parseImport(importPackage([importRow({ image_ref: "javascript:alert(1)" })]));
    expect(result.items[0].image).toBe("");
  });
});

describe("study selection", () => {
  it("excludes archived entries and obeys a maximum lesson size", () => {
    const items = [item({ id: "a" }), item({ id: "b", archived: true }), item({ id: "c" })];
    const selected = selectStudyItems(items, emptyProgress(), "learner-a", 1);
    expect(selected).toHaveLength(1);
    expect(selected.some((entry) => entry.archived)).toBe(false);
  });

  it("uses the selected learner's due dates", () => {
    const items = [item({ id: "a" }), item({ id: "b" })];
    const progress = emptyProgress();
    progress.states[progressKey("learner-a", "b", "spelling")] = { ...createInitialSkill(), dueAt: "2026-12-20T00:00:00.000Z" };
    progress.states[progressKey("learner-b", "a", "spelling")] = { ...createInitialSkill(), dueAt: "2026-12-20T00:00:00.000Z" };
    expect(selectStudyItems(items, progress, "learner-a", 1, "2026-12-21T00:00:00.000Z")[0].id).toBe("b");
    expect(selectStudyItems(items, progress, "learner-b", 1, "2026-12-21T00:00:00.000Z")[0].id).toBe("a");
  });

  it("can return an empty lesson without selecting unexpected entries", () => {
    expect(selectStudyItems([item()], emptyProgress(), "learner-a", 0)).toEqual([]);
    expect(selectStudyItems([], emptyProgress(), "learner-a", 8)).toEqual([]);
  });
});

describe("matching candidate ambiguity", () => {
  it("does not offer the same normalized word from two courses in one round", () => {
    const result = selectMatchingItems([
      item({ id: "ff-chair", term: "chair", course: "FF", image: "/images/ff-chair.svg" }),
      item({ id: "od-chair", term: " CHAIR ", course: "OD", image: "/images/od-chair.svg" }),
      item({ id: "table", term: "table", image: "/images/table.svg" }),
    ]);
    expect(result).toHaveLength(2);
    expect(result.filter(entry => entry.term.trim().toLowerCase() === "chair")).toHaveLength(1);
  });

  it("does not place terms with overlapping accepted aliases in one round", () => {
    const result = selectMatchingItems([
      item({ id: "colour", term: "colour", acceptedAnswers: ["color"], image: "/images/colour.svg" }),
      item({ id: "color", term: "color", image: "/images/color.svg" }),
      item({ id: "sofa", term: "sofa", acceptedAnswers: ["couch"], image: "/images/sofa.svg" }),
      item({ id: "couch", term: "couch", image: "/images/couch.svg" }),
    ]);
    expect(result).toHaveLength(2);
  });

  it("excludes missing images and obeys a round size limit without mutating input", () => {
    const items = [item({ id: "empty", image: "" }), item({ id: "a", term: "apple" }), item({ id: "b", term: "book" })];
    const before = structuredClone(items);
    const result = selectMatchingItems(items, 1);
    expect(result).toHaveLength(1);
    expect(result[0].image).not.toBe("");
    expect(items).toEqual(before);
  });
});
