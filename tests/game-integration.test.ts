import { describe, expect, it } from 'vitest';
import { applyAttempt, completeSession, emptyProgress, type Attempt, type VocabularyItem } from '../src/lib/domain';
import { validateWorkspace, type Workspace } from '../src/lib/cloud';
import { createWorkspacePersistence } from '../src/lib/workspace-storage';

const item: VocabularyItem = { id: 'parent-word', term: 'letter', meaningVi: 'lá thư riêng', course: 'Parent', unit: 'Own words', image: '/images/book.svg', acceptedAnswers: [], ipaUk: '', ipaUs: '', archived: true, revision: 7, parentEdited: true };
const event = (overrides: Partial<Attempt> = {}): Attempt => ({ eventId: 'old-event', learnerId: 'learner-a', itemId: item.id, skill: 'spelling', sessionId: 'old-session', correct: true, assisted: false, firstTry: true, at: '2026-12-22T10:00:00Z', ...overrides });
function oldWorkspace(): Workspace {
  let progress = applyAttempt(emptyProgress(), event());
  progress = applyAttempt(progress, event({ eventId: 'learner-b-old', learnerId: 'learner-b', correct: false }));
  return { learners: [{ id: 'learner-a', name: 'A', avatar: 'A', accent: 'en-GB' }, { id: 'learner-b', name: 'B', avatar: 'B', accent: 'en-US' }], items: [structuredClone(item)], progress };
}

describe('game update preservation across modules', () => {
  it('logs supported games and completions while keeping all old skill evidence and words', () => {
    const original = oldWorkspace();
    const snapshot = structuredClone(original);
    let progress = original.progress;
    for (let index = 0; index < 6; index++) {
      progress = applyAttempt(progress, event({ eventId: `practice-${index}`, learnerId: index % 2 ? 'learner-a' : 'learner-b', gameMode: index % 2 ? 'builder' : 'memory', responseMode: index % 2 ? 'tiles' : 'card-pairs', choiceCount: 6, practice: true, assisted: index % 2 === 0, correct: index % 3 === 0, sessionId: 'new-session' }));
    }
    progress = completeSession(progress, { learnerId: 'learner-a', sessionId: 'new-session', mode: 'builder', at: '2026-12-22T11:00:00Z' });
    expect(progress.states).toEqual(snapshot.progress.states);
    expect(progress.attempts.slice(0, 2)).toEqual(snapshot.progress.attempts);
    expect(progress.attempts).toHaveLength(8);
    expect(original).toEqual(snapshot);
    expect(original.items[0]).toEqual(item);
  });

  it('persists practice and one reward through durable storage reload without migration loss', async () => {
    const original = oldWorkspace();
    const beforeSkills = structuredClone(original.progress.states);
    const completion = { learnerId: 'learner-a', sessionId: 'new-session', mode: 'memory' as const, at: '2026-12-22T11:00:00Z' };
    const progress = completeSession(applyAttempt(original.progress, event({ eventId: 'practice', gameMode: 'memory', responseMode: 'memory', practice: true })), completion);
    const changed = { ...original, progress };
    let durable: Workspace | null = null;
    const adapter = { read: async () => durable && structuredClone(durable), write: async (value: Workspace) => { durable = structuredClone(value); } };
    await createWorkspacePersistence({ adapter }).save(changed);
    const loaded = await createWorkspacePersistence({ adapter }).load(() => { throw Error('Existing data must not invoke fallback'); });
    const rechecked = completeSession(loaded.workspace.progress, { ...completion, mode: 'builder' });
    expect(rechecked.completedSessions).toHaveLength(1);
    expect(rechecked.states).toEqual(beforeSkills);
    expect(loaded.workspace.items).toEqual(original.items);
    expect(loaded.workspace.learners).toEqual(original.learners);
    expect(rechecked.attempts.at(-1)?.practice).toBe(true);
  });

  it('retains practice metadata, archived custom words and reward ownership on cloud validation', () => {
    const original = oldWorkspace();
    let progress = applyAttempt(original.progress, event({ eventId: 'new-practice', learnerId: 'learner-b', gameMode: 'builder', responseMode: 'word-blocks', choiceCount: 3, practice: true, assisted: true }));
    progress = completeSession(progress, { learnerId: 'learner-b', sessionId: 'new-session', mode: 'builder', at: '2026-12-22T11:00:00Z' });
    const restored = validateWorkspace(JSON.parse(JSON.stringify({ ...original, progress })));
    expect(restored.progress.states).toEqual(original.progress.states);
    expect(restored.progress.attempts.at(-1)).toEqual(progress.attempts.at(-1));
    expect(restored.progress.completedSessions?.[0].learnerId).toBe('learner-b');
    expect(restored.items[0].id).toBe(item.id);
    expect(restored.items[0].archived).toBe(true);
    expect(restored.items[0].revision).toBe(7);
    expect(restored.items[0].meaningVi).toBe(item.meaningVi);
  });
});
