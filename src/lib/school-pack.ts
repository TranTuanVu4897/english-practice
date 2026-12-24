import sourcePackage from '../../content/grade2-term1-2026-2027/web-seed.json';
import { parseImport, type VocabularyItem } from './domain';

export const schoolSourceId = 'grade2-term1-2026-2027';
export const schoolItems = parseImport(sourcePackage).items;

// A school-pack upgrade only adds missing source identities. Existing parent
// edits, archived records and all progress stay intact; changes use normal import review.
export function addMissingSchoolItems(existing: VocabularyItem[]): {items: VocabularyItem[]; added: number} {
  const additions = schoolItems.filter(source => !existing.some(item => item.id === source.id ||
    (item.sourceDocumentId === schoolSourceId && item.externalId === source.externalId)));
  return {items: [...existing, ...additions], added: additions.length};
}
