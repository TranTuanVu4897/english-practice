import { describe, expect, it } from 'vitest';
import { applyAttempt, completeSession, emptyProgress, parseImport, type Attempt, type GameMode, type VocabularyItem } from '../src/lib/domain';
import { validateWorkspace, type Workspace } from '../src/lib/cloud';
import { createWorkspacePersistence } from '../src/lib/workspace-storage';
import { bingoReducer, createBingoState, hasBingo, isHuntChoiceCorrect, isPointInside, isSortingChoiceCorrect, validateSceneHotspots } from '../src/lib/advanced-games';
import { cozyRoom, getItemCategories, hasSortingContent, sceneItemMatches, selectSceneItems } from '../src/lib/game-content';

const word = (id: string, categories?: string[]): VocabularyItem => ({ id, term: id, meaningVi: 'nghĩa ' + id, course: 'QA', unit: 'Unit 1', image: '/images/' + id + '.jpg', ipaUk: '', ipaUs: '', acceptedAnswers: [], ...(categories === undefined ? {} : { categories }) });
const event = (changes: Partial<Attempt> = {}): Attempt => ({ eventId: 'old-event', learnerId: 'kid-a', itemId: 'apple', skill: 'spelling', sessionId: 'old-session', correct: true, assisted: false, firstTry: true, at: '2026-12-22T10:00:00Z', ...changes });
function fixture(): Workspace {
  return { learners: [{ id: 'kid-a', name: 'A', avatar: 'A', accent: 'en-GB' }, { id: 'kid-b', name: 'B', avatar: 'B', accent: 'en-US' }], items: [word('apple', ['food', 'fruit']), word('book', ['school'])], progress: applyAttempt(emptyProgress(), event()) };
}

describe('new game evidence through persistence and validation', () => {
  it.each(['listening', 'bingo', 'sorting', 'hunt'] as GameMode[])('%s practice preserves skills and earns one learner/session reward after reload', async mode => {
    const old = fixture(); const snapshot = structuredClone(old);
    let progress = old.progress;
    for (let index = 0; index < 3; index++) progress = applyAttempt(progress, event({ eventId: `${mode}-${index}`, gameMode: mode, responseMode: mode === 'listening' || mode === 'bingo' ? 'audio-choice' : mode === 'sorting' ? 'category-choice' : 'scene-hotspot', practice: true, assisted: true, correct: index > 0, choiceCount: 4, sessionId: 'new-session' }));
    const completion = { learnerId: 'kid-a', sessionId: 'new-session', mode, at: '2026-12-22T11:00:00Z' };
    progress = completeSession(progress, completion);
    const checked = validateWorkspace({ ...old, progress });
    expect(checked.progress.states).toEqual(snapshot.progress.states);
    expect(checked.items[0].categories).toEqual(['food', 'fruit']);
    let stored: Workspace | null = null;
    const adapter = { read: async () => stored, write: async (value: Workspace) => { stored = structuredClone(value); } };
    await createWorkspacePersistence({ adapter }).save(checked);
    const loaded = await createWorkspacePersistence({ adapter }).load(() => { throw Error('Do not reset saved data'); });
    expect(completeSession(loaded.workspace.progress, completion).completedSessions).toHaveLength(1);
    expect(loaded.workspace.progress.attempts.at(-1)?.gameMode).toBe(mode);
    expect(loaded.workspace.progress.states).toEqual(snapshot.progress.states);
    expect(loaded.workspace.items).toEqual(checked.items);
    expect(old).toEqual(snapshot);
  });

});

describe('category content roundtrip and multi-tag selection', () => {
  it('preserves parent multi-tags through import/export and cloud parsing', () => {
    const old = fixture();
    const imported = parseImport({ items: old.items }).items;
    const roundtrip = parseImport(JSON.parse(JSON.stringify({ schema_version: 1, items: imported })), imported);
    expect(roundtrip.added).toBe(0);
    expect(roundtrip.items[0].categories).toEqual(['food', 'fruit']);
    const checked = validateWorkspace({ ...old, items: roundtrip.items });
    expect(isSortingChoiceCorrect('fruit', checked.items[0].categories!, ['food', 'fruit', 'school'])).toBe(true);
    expect(isSortingChoiceCorrect('food', checked.items[0].categories!, ['food', 'fruit', 'school'])).toBe(true);
    expect(isSortingChoiceCorrect('school', checked.items[0].categories!, ['food', 'fruit', 'school'])).toBe(false);
    expect(isSortingChoiceCorrect('fruit', checked.items[0].categories!, ['school'])).toBe(false);
  });

  it('does not derive tags from the course/unit or fabricate tags on older vocabulary', () => {
    const imported = parseImport({ items: [word('old-word')] }).items[0];
    expect(imported.categories).toBeUndefined();
    expect(isSortingChoiceCorrect('QA', imported.categories ?? [])).toBe(false);
    expect(isSortingChoiceCorrect('Unit 1', imported.categories ?? [])).toBe(false);
  });
});

describe('bingo progression and evidence integration', () => {
  it('cannot advance an unheard/unanswered call through the pure board reducer', () => {
    const board = createBingoState(['apple', 'book', 'cat', 'dog'].map(id => word(id)), () => 0.4)!;
    expect(board).not.toBeNull();
    expect(bingoReducer(board, { type: 'next' })).toBe(board);
    expect(bingoReducer(board, { type: 'mark', itemId: 'outside-board' })).toBe(board);
    expect(hasBingo([], 2, [])).toBe(false);
  });

  it('marks each called item once and produces one reward for a winning round', () => {
    let board = createBingoState(['apple', 'book', 'cat', 'dog'].map(id => word(id)), () => 0.4)!;
    let progress = emptyProgress();
    for (let turn = 0; turn < board.callOrder.length && !board.won; turn++) {
      const target = board.callOrder[board.callIndex];
      const marked = bingoReducer(board, { type: 'mark', itemId: target });
      expect(bingoReducer(marked, { type: 'mark', itemId: target })).toBe(marked);
      progress = applyAttempt(progress, event({ eventId: `bingo-${board.callIndex}`, itemId: target, skill: 'recognition', practice: true, gameMode: 'bingo', responseMode: 'audio-choice', choiceCount: 4 }));
      board = marked.won ? marked : bingoReducer(marked, { type: 'next' });
    }
    expect(board.won).toBe(true);
    expect(hasBingo(board.board, board.side, board.markedIds)).toBe(true);
    expect(progress.states).toEqual({});
    const completion = { learnerId: 'kid-a', sessionId: 'bingo-round', mode: 'bingo' as const, at: '2026-12-22T11:00:00Z' };
    const once = completeSession(progress, completion);
    expect(completeSession(once, completion)).toBe(once);
  });
});

describe('reviewed hunt geometry and target identity', () => {
  it('checks distinct hotspots while rejecting an unrelated vocabulary target', () => {
    const hotspots = [{ id: 'apple-spot', itemId: 'apple', x: 10, y: 20, width: 15, height: 20 }, { id: 'book-spot', itemId: 'book', x: 50, y: 20, width: 15, height: 20 }];
    expect(() => validateSceneHotspots(hotspots)).not.toThrow();
    expect(isPointInside(hotspots[0], 17, 30)).toBe(true);
    expect(isPointInside(hotspots[1], 17, 30)).toBe(false);
    expect(isHuntChoiceCorrect(word('apple'), word('book'))).toBe(false);
    expect(isHuntChoiceCorrect(word('apple'), { ...word('source-apple'), term: 'APPLE' })).toBe(true);
  });

  it('uses only the supplied unit vocabulary, with no unrelated scene fallback', () => {
    const supplied = [{ ...word('unit-chair'), term: 'chair' }, { ...word('unrelated'), term: 'cat' }];
    expect(selectSceneItems(supplied).map(item => item.id)).toEqual(['unit-chair']);
    expect(selectSceneItems([word('cat')])).toEqual([]);
    expect(selectSceneItems([])).toEqual([]);
  });

  it('does not turn parent aliases or archived words into curated scene targets', () => {
    const clock = cozyRoom.spots.find(spot => spot.term === 'clock')!;
    const unrelated = { ...word('banana'), acceptedAnswers: ['clock'] };
    expect(sceneItemMatches(unrelated, clock)).toBe(false);
    expect(selectSceneItems([unrelated, { ...word('archived-clock'), term: 'clock', archived: true }])).toEqual([]);
  });

  it('keeps the reviewed scene within valid nonoverlapping normalized bounds', () => {
    expect(cozyRoom.spots).toHaveLength(4);
    expect(new Set(cozyRoom.spots.map(spot => spot.term)).size).toBe(4);
    expect(() => validateSceneHotspots(cozyRoom.spots.map(spot => ({ ...spot, itemId: spot.term })))).not.toThrow();
    expect(cozyRoom.provenance).not.toBe('');
  });
});

describe('reviewed categories and explicit parent choices', () => {
  it('keeps an explicitly empty category list instead of restoring defaults', () => {
    const table = word('table');
    expect(getItemCategories(table).length).toBeGreaterThan(0);
    expect(getItemCategories({ ...table, categories: [] })).toEqual([]);
    expect(hasSortingContent({ ...table, categories: [] })).toBe(false);
  });

  it('honors parent category overrides and does not infer from course/unit labels', () => {
    expect(getItemCategories({ ...word('table'), categories: ['parent-custom', 'parent-custom'] })).toEqual(['parent-custom']);
    expect(getItemCategories({ ...word('unreviewed'), course: 'Food', unit: 'Animals' })).toEqual([]);
  });
});
