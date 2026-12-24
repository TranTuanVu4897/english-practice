import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { addMissingSchoolItems, schoolItems, schoolSourceId } from '../src/lib/school-pack';

describe('school vocabulary pack and upgrade', () => {
  it('contains the reviewed 190 entries across two courses and 15 units', () => {
    expect(schoolItems).toHaveLength(190);
    expect(new Set(schoolItems.map(item => item.id)).size).toBe(190);
    expect(new Set(schoolItems.map(item => `${item.course}|${item.unit}`)).size).toBe(15);
    const courses = new Map<string, number>();
    for (const item of schoolItems) courses.set(item.course, (courses.get(item.course) ?? 0) + 1);
    expect([...courses.values()].sort((a, b) => a - b)).toEqual([70, 120]);
  });

  it('keeps source provenance and does not fabricate IPA for the PDF', () => {
    expect(schoolItems.every(item => item.sourceDocumentId === schoolSourceId)).toBe(true);
    expect(schoolItems.every(item => !item.ipaUk && !item.ipaUs)).toBe(true);
    expect(schoolItems.every(item => !item.audioUk && !item.audioUs)).toBe(true);
  });

  it('ships a local image for every word', () => {
    for (const item of schoolItems) {
      expect(item.image).toMatch(/^\/images\//);
      const local = path.resolve('public', '.' + item.image);
      expect(local.startsWith(path.resolve('public') + path.sep)).toBe(true);
      expect(existsSync(local), item.id).toBe(true);
    }
  });

  it('adds the complete pack to an empty vocabulary', () => {
    const result = addMissingSchoolItems([]);
    expect(result.added).toBe(190);
    expect(result.items).toHaveLength(190);
  });

  it('does not duplicate an already installed pack', () => {
    const result = addMissingSchoolItems(schoolItems);
    expect(result.added).toBe(0);
    expect(result.items).toEqual(schoolItems);
  });

  it('preserves parent edits, archive state and revision during an upgrade', () => {
    const edited = { ...schoolItems[0], term: 'parent-custom-term', archived: true, revision: 9, parentEdited: true };
    const snapshot = structuredClone(edited);
    const result = addMissingSchoolItems([edited]);
    expect(result.added).toBe(189);
    expect(result.items[0]).toEqual(snapshot);
    expect(edited).toEqual(snapshot);
    expect(result.items.filter(item => item.externalId === edited.externalId && item.sourceDocumentId === schoolSourceId)).toHaveLength(1);
  });

  it('recognizes an existing source identity even if its local database ID changed', () => {
    const existing = { ...schoolItems[0], id: 'custom-database-id' };
    const result = addMissingSchoolItems([existing]);
    expect(result.added).toBe(189);
    expect(result.items[0].id).toBe('custom-database-id');
    expect(result.items).toHaveLength(190);
  });

  it('retains unrelated parent-created vocabulary', () => {
    const custom = { ...schoolItems[0], id: 'custom-word', externalId: 'custom-word', sourceDocumentId: 'parent-content', term: 'custom' };
    const result = addMissingSchoolItems([custom]);
    expect(result.added).toBe(190);
    expect(result.items).toHaveLength(191);
    expect(result.items[0]).toEqual(custom);
  });
});
