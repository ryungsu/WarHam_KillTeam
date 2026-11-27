import type { BattlePhoto } from './battlePhotos';

type ZipEntry = {
  name: Uint8Array;
  data: ArrayBuffer;
  checksum: number;
  time: number;
  date: number;
  offset: number;
};

const encoder = new TextEncoder();
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit++) {
    crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  }
  return crc >>> 0;
});

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function blobPart(bytes: Uint8Array): ArrayBuffer {
  return bytes.slice().buffer as ArrayBuffer;
}

function dosTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return { time: 0, date: 33 };
  const year = Math.max(1980, date.getFullYear());
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

function imageExtension(blob: Blob) {
  const type = blob.type.toLowerCase();
  if (type.includes('jpeg') || type.includes('jpg')) return 'jpg';
  if (type.includes('png')) return 'png';
  if (type.includes('webp')) return 'webp';
  if (type.includes('gif')) return 'gif';
  if (type.includes('heic')) return 'heic';
  return 'img';
}

export async function createBattlePhotosZip(records: BattlePhoto[]): Promise<Blob> {
  if (records.length > 0xffff) throw new Error('ZIP supports up to 65,535 photos.');
  const ordered = [...records].sort((a, b) => a.tp - b.tp || a.capturedAt.localeCompare(b.capturedAt));
  const entries: ZipEntry[] = [];
  const sequenceByTp = new Map<number, number>();
  let offset = 0;

  for (let index = 0; index < ordered.length; index++) {
    const photo = ordered[index];
    const label = photo.tp === 0 ? 'TP-0-배치' : `TP-${photo.tp}`;
    const withinTurn = (sequenceByTp.get(photo.tp) ?? 0) + 1;
    sequenceByTp.set(photo.tp, withinTurn);
    const stamp = dosTimestamp(photo.capturedAt);
    const captured = new Date(photo.capturedAt);
    const fileStamp = Number.isNaN(captured.valueOf())
      ? 'unknown-time'
      : captured.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const name = encoder.encode(`${label}/${fileStamp}_${String(withinTurn).padStart(2, '0')}.${imageExtension(photo.blob)}`);
    const data = await photo.blob.arrayBuffer();
    const bytes = new Uint8Array(data);
    const checksum = crc32(bytes);
    entries.push({ name, data, checksum, ...stamp, offset });
    offset += 30 + name.byteLength + data.byteLength;
  }

  if (offset > 0xffffffff) throw new Error('ZIP64 is not supported for this download size.');
  const chunks: BlobPart[] = [];
  for (const entry of entries) {
    const header = new Uint8Array(30);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 0x0800, true);
    view.setUint16(8, 0, true);
    view.setUint16(10, entry.time, true);
    view.setUint16(12, entry.date, true);
    view.setUint32(14, entry.checksum, true);
    view.setUint32(18, entry.data.byteLength, true);
    view.setUint32(22, entry.data.byteLength, true);
    view.setUint16(26, entry.name.byteLength, true);
    view.setUint16(28, 0, true);
    chunks.push(blobPart(header), blobPart(entry.name), entry.data);
  }

  const centralOffset = offset;
  for (const entry of entries) {
    const header = new Uint8Array(46);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 20, true);
    view.setUint16(8, 0x0800, true);
    view.setUint16(10, 0, true);
    view.setUint16(12, entry.time, true);
    view.setUint16(14, entry.date, true);
    view.setUint32(16, entry.checksum, true);
    view.setUint32(20, entry.data.byteLength, true);
    view.setUint32(24, entry.data.byteLength, true);
    view.setUint16(28, entry.name.byteLength, true);
    view.setUint16(30, 0, true);
    view.setUint16(32, 0, true);
    view.setUint16(34, 0, true);
    view.setUint16(36, 0, true);
    view.setUint32(38, 0, true);
    view.setUint32(42, entry.offset, true);
    chunks.push(blobPart(header), blobPart(entry.name));
    offset += header.byteLength + entry.name.byteLength;
  }

  const centralSize = offset - centralOffset;
  if (offset > 0xffffffff) throw new Error('ZIP64 is not supported for this download size.');
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, entries.length, true);
  endView.setUint16(10, entries.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, centralOffset, true);
  endView.setUint16(20, 0, true);
  chunks.push(end);

  return new Blob(chunks, { type: 'application/zip' });
}
