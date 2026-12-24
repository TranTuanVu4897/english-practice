import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPronunciationPlayer, type AudioSource, type PronunciationEnvironment } from '../src/lib/pronunciation';
import type { VocabularyItem } from '../src/lib/domain';

const item = (id = 'apple', audio = false): VocabularyItem => ({ id, term: id, meaningVi: id, course: 'QA', unit: '1', image: '/images/qa.jpg', acceptedAnswers: [], ipaUk: '', ipaUs: '', ...(audio ? { audioUk: 'https://example.test/' + id + '.mp3' } : {}) });
function harness(voices = [{ lang: 'en-GB', name: 'UK' }]) {
  const audio: AudioSource = { play: vi.fn(async () => {}), pause: vi.fn(), onended: null, onerror: null };
  const speech: Array<{ end: () => void; error: () => void }> = [];
  const env: PronunciationEnvironment = { createAudio: vi.fn(() => audio), getVoices: vi.fn(() => voices), speak: vi.fn((_text, _accent, _voice, events) => { speech.push(events); }), cancel: vi.fn() };
  const notify = vi.fn(); const player = createPronunciationPlayer(env, notify);
  return { player, env, notify, audio, speech };
}
afterEach(() => vi.useRealTimers());

describe('pronunciation completion and lifecycle gate', () => {
  it('does not unlock answers on the fulfilled play promise; only ended unlocks the matching item/accent', async () => {
    const h = harness(); const word = item('apple', true);
    h.player.play(word, 'en-GB'); await Promise.resolve();
    expect(h.player.getSnapshot().phase).toBe('playing'); expect(h.player.isReady(word, 'en-GB')).toBe(false);
    h.audio.onended!(); expect(h.player.isReady(word, 'en-GB')).toBe(true);
    expect(h.player.isReady(word, 'en-US')).toBe(false); expect(h.player.isReady(item('book'), 'en-GB')).toBe(false);
    h.player.dispose();
  });

  it('waits for speech completion and refuses a foreign accent', () => {
    const h = harness(); const word = item();
    expect(h.player.canPlay(word, 'en-US')).toBe(false);
    h.player.play(word, 'en-US'); expect(h.env.speak).not.toHaveBeenCalled(); expect(h.player.getSnapshot().phase).toBe('error');
    h.player.play(word, 'en-GB'); expect(h.player.isReady(word, 'en-GB')).toBe(false);
    h.speech[0].end(); expect(h.player.isReady(word, 'en-GB')).toBe(true); h.player.dispose();
  });

  it('invalidates old callbacks on replay and on question changes', () => {
    const h = harness(); const first = item('apple'); const next = item('book');
    h.player.play(first, 'en-GB'); const old = h.speech[0];
    h.player.play(first, 'en-GB'); old.end(); expect(h.player.isReady(first, 'en-GB')).toBe(false);
    h.speech[1].end(); expect(h.player.isReady(first, 'en-GB')).toBe(true);
    h.player.play(next, 'en-GB'); h.speech[1].end(); h.speech[1].error();
    expect(h.player.getSnapshot().phase).toBe('playing'); expect(h.player.isReady(next, 'en-GB')).toBe(false);
    h.speech[2].end(); expect(h.player.isReady(next, 'en-GB')).toBe(true); h.player.dispose();
  });

  it('stops active audio, detaches handlers and ignores captured callbacks after cancellation', () => {
    const h = harness(); const word = item('apple', true); h.player.play(word, 'en-GB');
    const ended = h.audio.onended!, error = h.audio.onerror!;
    h.player.stop(); expect(h.audio.pause).toHaveBeenCalled(); expect(h.audio.onended).toBeNull(); expect(h.audio.onerror).toBeNull();
    ended(); error(); expect(h.player.getSnapshot().phase).toBe('idle'); expect(h.player.isReady(word, 'en-GB')).toBe(false); h.player.dispose();
  });

  it('rejects audio loading errors and rejected play promises without becoming ready', async () => {
    const h = harness(); const word = item('apple', true);
    vi.mocked(h.audio.play).mockRejectedValueOnce(Error('autoplay rejected'));
    h.player.play(word, 'en-GB'); await Promise.resolve(); await Promise.resolve();
    expect(h.player.getSnapshot().phase).toBe('error'); expect(h.player.isReady(word, 'en-GB')).toBe(false);
    h.player.play(word, 'en-GB'); h.audio.onerror!(); expect(h.player.getSnapshot().phase).toBe('error'); h.player.dispose();
  });

  it.each(['createAudio', 'speak', 'getVoices'] as const)('handles native %s throwing without unlocking', method => {
    const h = harness(); vi.mocked(h.env[method]).mockImplementation(() => { throw Error('native failure'); });
    const word = item('apple', method === 'createAudio');
    expect(() => h.player.play(word, 'en-GB')).not.toThrow(); expect(h.player.getSnapshot().phase).toBe('error'); expect(h.player.isReady(word, 'en-GB')).toBe(false); h.player.dispose();
  });

  it('times out a hung utterance and ignores an end callback arriving after timeout', () => {
    vi.useFakeTimers(); const h = harness(); const word = item(); h.player.play(word, 'en-GB');
    vi.advanceTimersByTime(20_000); expect(h.player.getSnapshot().phase).toBe('error');
    h.speech[0].end(); expect(h.player.isReady(word, 'en-GB')).toBe(false); h.player.dispose();
  });

  it('never notifies or starts another playback after disposal', () => {
    const h = harness(); const word = item(); h.player.play(word, 'en-GB'); const old = h.speech[0];
    h.player.dispose(); const notifications = h.notify.mock.calls.length; const plays = vi.mocked(h.env.speak).mock.calls.length;
    old.end(); old.error(); h.player.play(word, 'en-GB');
    expect(h.notify).toHaveBeenCalledTimes(notifications); expect(h.env.speak).toHaveBeenCalledTimes(plays); expect(h.player.isReady(word, 'en-GB')).toBe(false);
  });

  it('reports unavailable capability rather than throwing when voice enumeration fails', () => {
    const h = harness(); vi.mocked(h.env.getVoices).mockImplementation(() => { throw Error('voice service unavailable'); });
    expect(() => h.player.canPlay(item(), 'en-GB')).not.toThrow();
    expect(h.player.canPlay(item(), 'en-GB')).toBe(false); h.player.dispose();
  });
});
