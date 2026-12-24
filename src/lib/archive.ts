export interface ZipEntry {
  name: string;
  async(type: 'string' | 'base64'): Promise<string>;
  async(type: 'uint8array'): Promise<Uint8Array>;
}
export interface ZipArchive {
  files: Record<string, ZipEntry>;
  file(name: string): ZipEntry | null;
}
declare global {
  interface Window {
    JSZip?: { loadAsync(input: Blob, options?: {checkCRC32: boolean}): Promise<ZipArchive> };
  }
}

// Check directory metadata before the ZIP library expands any content. This is
// an import resource limit, not permission to trust the content or review flags.
export function inspectZipHeaders(bytes: Uint8Array): {entries: number; expandedBytes: number} {
  if (bytes.length > 20_000_000 || bytes.length < 22) throw new Error('Gói ZIP không hợp lệ hoặc vượt 20 MB.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let offset = bytes.length - 22; offset >= Math.max(0, bytes.length - 65_557); offset--) {
    if (view.getUint32(offset, true) === 0x06054b50 && offset + 22 + view.getUint16(offset + 20, true) === bytes.length) {
      end = offset; break;
    }
  }
  if (end < 0) throw new Error('Không tìm được danh mục ZIP.');
  const entries = view.getUint16(end + 10, true);
  const size = view.getUint32(end + 12, true);
  const directoryStart = view.getUint32(end + 16, true);
  if (view.getUint16(end + 4, true) || view.getUint16(end + 6, true)
      || view.getUint16(end + 8, true) !== entries || entries < 1 || entries > 1000
      || size === 0xffffffff || directoryStart === 0xffffffff || directoryStart + size !== end) {
    throw new Error('Không hỗ trợ ZIP nhiều phần, ZIP64 hoặc quá 1000 tệp.');
  }
  let cursor = directoryStart;
  let expandedBytes = 0;
  const names = new Set<string>();
  const regions: Array<[number, number]> = [];
  const decoder = new TextDecoder('utf-8', {fatal: true});
  for (let index = 0; index < entries; index++) {
    if (cursor + 46 > end || view.getUint32(cursor, true) !== 0x02014b50) throw new Error('Danh mục ZIP bị hỏng.');
    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const packed = view.getUint32(cursor + 20, true);
    const expanded = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const recordLength = 46 + nameLength + view.getUint16(cursor + 30, true) + view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    if (cursor + recordLength > end || !nameLength || localOffset + 30 > directoryStart || view.getUint16(cursor + 34, true) !== 0
        || (flags & 1) || ![0, 8].includes(method) || packed === 0xffffffff || expanded === 0xffffffff) {
      throw new Error('Tệp ZIP có định dạng hoặc mã hóa không được hỗ trợ.');
    }
    const nameBytes = bytes.subarray(cursor + 46, cursor + 46 + nameLength);
    const name = decoder.decode(nameBytes);
    const parts = name.replace(/\/$/, '').split('/');
    if (name.startsWith('/') || /[\\:\x00]/.test(name) || parts.some(part => !part || part === '.' || part === '..') || names.has(name)) {
      throw new Error('Gói ZIP có đường dẫn không hợp lệ hoặc tệp trùng tên.');
    }
    names.add(name);
    if (expanded > 5_000_000 || (expanded > 1_000_000 && expanded / Math.max(1, packed) > 200)) {
      throw new Error('Tệp trong ZIP quá lớn hoặc có tỷ lệ nén bất thường.');
    }
    expandedBytes += expanded;
    if (expandedBytes > 30_000_000) throw new Error('Tổng nội dung ZIP vượt 30 MB.');
    if (view.getUint32(localOffset, true) !== 0x04034b50 || view.getUint16(localOffset + 6, true) !== flags
        || view.getUint16(localOffset + 8, true) !== method || view.getUint16(localOffset + 26, true) !== nameLength) {
      throw new Error('Thông tin tệp ZIP không nhất quán.');
    }
    if (!(flags & 8) && (view.getUint32(localOffset + 14, true) !== view.getUint32(cursor + 16, true)
        || view.getUint32(localOffset + 18, true) !== packed || view.getUint32(localOffset + 22, true) !== expanded)) {
      throw new Error('Kích thước hoặc checksum tệp ZIP không nhất quán.');
    }
    const nameStart = localOffset + 30;
    const contentStart = nameStart + nameLength + view.getUint16(localOffset + 28, true);
    if (contentStart + packed > directoryStart || decoder.decode(bytes.subarray(nameStart, nameStart + nameLength)) !== name) {
      throw new Error('Vùng dữ liệu ZIP bị hỏng.');
    }
    const region: [number, number] = [localOffset, contentStart + packed];
    if (regions.some(([start, finish]) => region[0] < finish && region[1] > start)) throw new Error('Vùng dữ liệu ZIP bị chồng lặp.');
    regions.push(region);
    cursor += recordLength;
  }
  if (cursor !== end) throw new Error('Kích thước danh mục ZIP không khớp.');
  if (!names.has('import.json')) throw new Error('Gói ZIP cần có import.json.');
  return {entries, expandedBytes};
}

export async function loadZip(input: Blob): Promise<ZipArchive> {
  if (!window.JSZip) throw new Error('Không tải được bộ đọc ZIP. Hãy tải lại trang hoặc nhập JSON.');
  inspectZipHeaders(new Uint8Array(await input.arrayBuffer()));
  return window.JSZip.loadAsync(input, {checkCRC32: true});
}
