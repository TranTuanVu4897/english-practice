import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { inspectZipHeaders } from '../src/lib/archive';
import { parseImport } from '../src/lib/domain';

// Run explicitly against a generated package; keep the original school PDF private.
// Approved cropped assets are included with the app's curriculum seed.
// QA_SOURCE_PACKAGE=<absolute import.json> QA_SOURCE_ZIP=<absolute zip> vitest ...
const packagePath = process.env.QA_SOURCE_PACKAGE;
const zipPath = process.env.QA_SOURCE_ZIP;

describe.skipIf(!packagePath)('actual PDF vocabulary package', () => {
  const readPackage = () => JSON.parse(readFileSync(packagePath!, 'utf8'));

  it('has consistent approved counts, all 15 course/unit identities and source pages', () => {
    const data = readPackage();
    expect(data.manifest.schema_version).toBe(1);
    expect(data.vocabulary.length).toBeGreaterThan(0);
    expect(data.manifest.item_count).toBe(data.vocabulary.length);
    const identities = new Set<string>();
    const units = new Set<string>();
    const courses = new Set<string>();
    for (const row of data.vocabulary) {
      expect(row.review_status).toBe('approved');
      expect(row.term.trim().length).toBeGreaterThan(0);
      expect(row.meaning_vi.trim().length).toBeGreaterThan(0);
      expect([3, 4, 5, 12, 13, 14, 15, 16]).toContain(row.source_page);
      expect(identities.has(row.external_id)).toBe(false);
      identities.add(row.external_id);
      units.add(`${row.course}|${row.unit}`);
      courses.add(row.course);
    }
    expect(units.size).toBe(15);
    expect(courses.size).toBe(2);
  });

  it('provides a real relative image file for every approved row', () => {
    const data = readPackage();
    for (const row of data.vocabulary) {
      expect(row.image_ref).toMatch(/^assets\/images\/[A-Za-z0-9_.-]+\.(png|jpe?g)$/i);
      const asset = path.resolve(path.dirname(packagePath!), row.image_ref);
      expect(asset.startsWith(path.resolve(path.dirname(packagePath!)) + path.sep)).toBe(true);
      expect(existsSync(asset), row.external_id).toBe(true);
      expect(readFileSync(asset).length).toBeGreaterThan(0);
    }
  });

  it('imports twice without duplicate words or changed identities', () => {
    const data = readPackage();
    // Equivalent to resolving ZIP assets before the app's domain import.
    for (const row of data.vocabulary) {
      const image = readFileSync(path.join(path.dirname(packagePath!), row.image_ref));
      row.image_ref = `data:image/png;base64,${image.toString('base64')}`;
    }
    const first = parseImport(data);
    const second = parseImport(data, first.items);
    expect(first.added).toBe(data.vocabulary.length);
    expect(second.added).toBe(0);
    expect(second.updated).toBe(0);
    expect(second.skipped).toBe(data.vocabulary.length);
    expect(second.items).toEqual(first.items);
    expect(second.items.every(item => item.image.startsWith('data:image/'))).toBe(true);
  });

  it.skipIf(!zipPath)('passes web ZIP preflight and actual CRC-checked decoding', async () => {
    const bytes = readFileSync(zipPath!);
    const header = inspectZipHeaders(bytes);
    expect(header.entries).toBeGreaterThan(readPackage().vocabulary.length);
    const module = { exports: {} as any };
    const context = vm.createContext({ module, exports: module.exports, Buffer, Uint8Array, ArrayBuffer, setTimeout, clearTimeout, setImmediate, clearImmediate });
    vm.runInContext(readFileSync('public/vendor/jszip-3.10.1.min.js', 'utf8'), context);
    const decoded = await module.exports.loadAsync(bytes, { checkCRC32: true });
    const actual = JSON.parse(await decoded.file('import.json').async('string'));
    expect(actual.vocabulary.length).toBe(readPackage().vocabulary.length);
    for (const row of actual.vocabulary) expect(decoded.file(row.image_ref), row.external_id).not.toBeNull();
  });
});
