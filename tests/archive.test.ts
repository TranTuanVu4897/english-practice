import { afterEach, describe, expect, it, vi } from 'vitest';
import { inspectZipHeaders, loadZip } from '../src/lib/archive';

// These are ZIP header fixtures, not compressed-content/decompression tests.
// Keep central/local records consistent except where a case deliberately corrupts them.
interface EntrySpec {
  name: string;
  payload?: Uint8Array;
  expandedSize?: number;
  method?: number;
  flags?: number;
}
function makeZip(entries: EntrySpec[] = [{ name: 'import.json' }]) {
  const encode = (text: string) => new TextEncoder().encode(text);
  const records = entries.map(entry => ({
    ...entry, nameBytes: encode(entry.name), payload: entry.payload ?? encode('{}'),
  }));
  const localSize = records.reduce((sum, entry) => sum + 30 + entry.nameBytes.length + entry.payload.length, 0);
  const centralSize = records.reduce((sum, entry) => sum + 46 + entry.nameBytes.length, 0);
  const bytes = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(bytes.buffer);
  const locals: number[] = [], central: number[] = [];
  let cursor = 0;
  for (const entry of records) {
    locals.push(cursor);
    view.setUint32(cursor, 0x04034b50, true);
    view.setUint16(cursor + 4, 20, true);
    view.setUint16(cursor + 6, entry.flags ?? 0, true);
    view.setUint16(cursor + 8, entry.method ?? 0, true);
    view.setUint32(cursor + 18, entry.payload.length, true);
    view.setUint32(cursor + 22, entry.expandedSize ?? entry.payload.length, true);
    view.setUint16(cursor + 26, entry.nameBytes.length, true);
    bytes.set(entry.nameBytes, cursor + 30);
    bytes.set(entry.payload, cursor + 30 + entry.nameBytes.length);
    cursor += 30 + entry.nameBytes.length + entry.payload.length;
  }
  records.forEach((entry, index) => {
    central.push(cursor);
    view.setUint32(cursor, 0x02014b50, true);
    view.setUint16(cursor + 4, 20, true);
    view.setUint16(cursor + 6, 20, true);
    view.setUint16(cursor + 8, entry.flags ?? 0, true);
    view.setUint16(cursor + 10, entry.method ?? 0, true);
    view.setUint32(cursor + 20, entry.payload.length, true);
    view.setUint32(cursor + 24, entry.expandedSize ?? entry.payload.length, true);
    view.setUint16(cursor + 28, entry.nameBytes.length, true);
    view.setUint32(cursor + 42, locals[index], true);
    bytes.set(entry.nameBytes, cursor + 46);
    cursor += 46 + entry.nameBytes.length;
  });
  const end = cursor;
  view.setUint32(end, 0x06054b50, true);
  view.setUint16(end + 8, entries.length, true);
  view.setUint16(end + 10, entries.length, true);
  view.setUint32(end + 12, centralSize, true);
  view.setUint32(end + 16, localSize, true);
  return { bytes, view, locals, central, end };
}

describe('ZIP preflight headers', () => {
  it('accepts a structurally valid stored archive and reports declared totals', () => {
    const fixture = makeZip([{ name: 'import.json' }, { name: 'assets/images/a.png', payload: new Uint8Array([1, 2, 3]) }]);
    expect(inspectZipHeaders(fixture.bytes)).toEqual({ entries: 2, expandedBytes: 5 });
  });

  it('accepts normal deflate headers without trying to decode payloads', () => {
    const fixture = makeZip([{ name: 'import.json', method: 8, payload: new Uint8Array(100), expandedSize: 200 }]);
    expect(inspectZipHeaders(fixture.bytes).entries).toBe(1);
    expect(inspectZipHeaders(fixture.bytes).expandedBytes).toBe(200);
  });

  it('rejects empty, undersized and non-ZIP inputs', () => {
    for (const bytes of [new Uint8Array(), new Uint8Array(21), new Uint8Array(100)]) {
      expect(() => inspectZipHeaders(bytes)).toThrow();
    }
    expect(() => inspectZipHeaders(makeZip([]).bytes)).toThrow();
  });

  it('rejects archives larger than the compressed-file limit', () => {
    expect(() => inspectZipHeaders(new Uint8Array(21 * 1024 * 1024))).toThrow();
  });

  it('rejects more than 1000 entries', () => {
    const fixture = makeZip(Array.from({ length: 1001 }, (_, index) => ({ name: `file-${index}.json` })));
    expect(() => inspectZipHeaders(fixture.bytes)).toThrow();
  });

  it('rejects an entry above the expanded per-entry limit', () => {
    const fixture = makeZip([{ name: 'import.json', method: 8, payload: new Uint8Array(100_000), expandedSize: 6 * 1024 * 1024 }]);
    expect(() => inspectZipHeaders(fixture.bytes)).toThrow();
  });

  it('rejects excessive total expanded bytes even when each entry is within its cap', () => {
    const fixture = makeZip(Array.from({ length: 8 }, (_, index) => ({
      name: index === 0 ? 'import.json' : `assets/images/${index}.png`,
      method: 8, payload: new Uint8Array(50_000), expandedSize: 4 * 1024 * 1024,
    })));
    expect(() => inspectZipHeaders(fixture.bytes)).toThrow();
  });

  it('rejects a suspicious compression ratio above 200 for a large expanded entry', () => {
    const fixture = makeZip([{ name: 'import.json', method: 8, payload: new Uint8Array(1_000), expandedSize: 2 * 1024 * 1024 }]);
    expect(() => inspectZipHeaders(fixture.bytes)).toThrow();
  });

  it('rejects traversal, absolute paths, drive names, backslashes and NUL names', () => {
    for (const name of ['../import.json', 'assets/../import.json', '/import.json', 'C:/import.json', 'assets\\a.png', 'bad\0name.json']) {
      expect(() => inspectZipHeaders(makeZip([{ name }]).bytes), name).toThrow();
    }
  });

  it('rejects duplicate archive filenames', () => {
    expect(() => inspectZipHeaders(makeZip([{ name: 'import.json' }, { name: 'import.json' }]).bytes)).toThrow();
  });

  it('rejects encrypted and unsupported compression entries', () => {
    expect(() => inspectZipHeaders(makeZip([{ name: 'import.json', flags: 1 }]).bytes)).toThrow();
    expect(() => inspectZipHeaders(makeZip([{ name: 'import.json', method: 99 }]).bytes)).toThrow();
  });

  it('rejects split archives and ZIP64 markers', () => {
    for (const field of ['disk', 'centralDisk', 'count', 'centralSize', 'centralOffset']) {
      const fixture = makeZip();
      if (field === 'disk') fixture.view.setUint16(fixture.end + 4, 1, true);
      if (field === 'centralDisk') fixture.view.setUint16(fixture.end + 6, 1, true);
      if (field === 'count') fixture.view.setUint16(fixture.end + 10, 0xffff, true);
      if (field === 'centralSize') fixture.view.setUint32(fixture.end + 12, 0xffffffff, true);
      if (field === 'centralOffset') fixture.view.setUint32(fixture.end + 16, 0xffffffff, true);
      expect(() => inspectZipHeaders(fixture.bytes), field).toThrow();
    }
    const centralDisk = makeZip();
    centralDisk.view.setUint16(centralDisk.central[0] + 34, 1, true);
    expect(() => inspectZipHeaders(centralDisk.bytes)).toThrow();
  });

  it('rejects a missing or truncated end record and impossible central bounds', () => {
    const fixture = makeZip();
    expect(() => inspectZipHeaders(fixture.bytes.slice(0, -1))).toThrow();
    fixture.view.setUint32(fixture.end + 16, fixture.bytes.length + 1, true);
    expect(() => inspectZipHeaders(fixture.bytes)).toThrow();
  });

  it('rejects central records with an invalid signature or overflowing variable lengths', () => {
    const badSignature = makeZip();
    badSignature.view.setUint32(badSignature.central[0], 0, true);
    expect(() => inspectZipHeaders(badSignature.bytes)).toThrow();
    const badLength = makeZip();
    badLength.view.setUint16(badLength.central[0] + 28, 0xffff, true);
    expect(() => inspectZipHeaders(badLength.bytes)).toThrow();
  });

  it('rejects local header pointers that land outside the archive or in the central directory', () => {
    for (const outside of [true, false]) {
      const fixture = makeZip();
      fixture.view.setUint32(fixture.central[0] + 42, outside ? fixture.bytes.length + 10 : fixture.central[0], true);
      expect(() => inspectZipHeaders(fixture.bytes)).toThrow();
    }
  });

  it('rejects local/central filename, flags, compression and size mismatches', () => {
    for (const field of ['name', 'flags', 'method', 'compressed', 'expanded']) {
      const fixture = makeZip();
      const local = fixture.locals[0];
      if (field === 'name') fixture.bytes[local + 30] = 'X'.charCodeAt(0);
      if (field === 'flags') fixture.view.setUint16(local + 6, 1, true);
      if (field === 'method') fixture.view.setUint16(local + 8, 8, true);
      if (field === 'compressed') fixture.view.setUint32(local + 18, 999, true);
      if (field === 'expanded') fixture.view.setUint32(local + 22, 999, true);
      expect(() => inspectZipHeaders(fixture.bytes), field).toThrow();
    }
  });

  it('rejects local entry regions that overlap', () => {
    // Embed a second matching local header inside the first file's payload.
    // Both names/sizes/flags still match their central records, so bounds
    // checks alone are insufficient: the physical entry regions overlap.
    const nested = makeZip([{ name: 'nested.json' }]);
    const fixture = makeZip([{ name: 'import.json', payload: nested.bytes }, { name: 'nested.json' }]);
    const nestedLocalOffset = fixture.locals[0] + 30 + new TextEncoder().encode('import.json').length;
    fixture.view.setUint32(fixture.central[1] + 42, nestedLocalOffset, true);
    expect(() => inspectZipHeaders(fixture.bytes)).toThrow();
  });

  it('does not mutate the bytes while inspecting the archive', () => {
    const fixture = makeZip();
    const before = fixture.bytes.slice();
    inspectZipHeaders(fixture.bytes);
    expect(fixture.bytes).toEqual(before);
  });
});

describe('ZIP loader integration', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rejects unsafe headers before asking JSZip to expand any content', async () => {
    const decode = vi.fn().mockResolvedValue({ files: {}, file: () => null });
    vi.stubGlobal('window', { JSZip: { loadAsync: decode } });
    const unsafe = makeZip([{ name: '../import.json' }]);
    await expect(loadZip(new Blob([unsafe.bytes]))).rejects.toThrow();
    expect(decode).not.toHaveBeenCalled();
  });

  it('passes a validated archive to the decoder exactly once', async () => {
    const decoded = { files: {}, file: () => null };
    const decode = vi.fn().mockResolvedValue(decoded);
    vi.stubGlobal('window', { JSZip: { loadAsync: decode } });
    const fixture = makeZip();
    const result = await loadZip(new Blob([fixture.bytes]));
    expect(result).toBe(decoded);
    expect(decode).toHaveBeenCalledTimes(1);
  });
});
