/**
 * Image helpers that work on raw bytes, without an image library.
 */

export type SniffedImageType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';

/**
 * Reads the file's first bytes, because the declared MIME type comes from the
 * client and can be anything. SVG is deliberately not recognized (it can carry scripts).
 */
export function sniffImageType(buf: Buffer): SniffedImageType | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return 'image/png';
  if (buf.length >= 6 && ['GIF87a', 'GIF89a'].includes(buf.subarray(0, 6).toString('ascii')))
    return 'image/gif';
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  )
    return 'image/webp';
  return null;
}

/**
 * JPEG: drops APP1 to APP15 segments (EXIF with camera, GPS position and
 * owner, XMP, IPTC) and comments; keeps APP0 (JFIF) and everything needed to
 * decode the picture.
 */
function stripJpeg(buf: Buffer): Buffer {
  const parts: Buffer[] = [buf.subarray(0, 2)];
  let offset = 2;
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff) return buf; // Not where a marker should be: leave the file alone.
    const marker = buf[offset + 1] ?? 0;
    // Start of scan: the compressed picture follows until the end of the file.
    if (marker === 0xda) {
      parts.push(buf.subarray(offset));
      return Buffer.concat(parts);
    }
    const length = buf.readUInt16BE(offset + 2);
    const end = offset + 2 + length;
    if (length < 2 || end > buf.length) return buf;
    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadata) parts.push(buf.subarray(offset, end));
    offset = end;
  }
  return buf;
}

/** PNG chunks needed to show the picture; text, EXIF and time chunks are dropped. */
const PNG_KEEP = new Set([
  'IHDR',
  'PLTE',
  'IDAT',
  'IEND',
  'tRNS',
  'gAMA',
  'cHRM',
  'sRGB',
  'iCCP',
  'sBIT',
  'pHYs',
]);

function stripPng(buf: Buffer): Buffer {
  const parts: Buffer[] = [buf.subarray(0, 8)];
  let offset = 8;
  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const end = offset + 12 + length;
    if (end > buf.length) return buf;
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    if (PNG_KEEP.has(type)) parts.push(buf.subarray(offset, end));
    offset = end;
    if (type === 'IEND') break;
  }
  return Buffer.concat(parts);
}

/** WebP: drops the EXIF and XMP chunks and clears their flags in the VP8X header. */
function stripWebp(buf: Buffer): Buffer {
  const parts: Buffer[] = [];
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const type = buf.subarray(offset, offset + 4).toString('ascii');
    const size = buf.readUInt32LE(offset + 4);
    const end = offset + 8 + size + (size % 2);
    if (end > buf.length + 1) return buf;
    if (type !== 'EXIF' && type !== 'XMP ') {
      const chunk = Buffer.from(buf.subarray(offset, Math.min(end, buf.length)));
      // VP8X flags byte: bit 3 is EXIF, bit 2 is XMP.
      if (type === 'VP8X' && chunk.length > 8) chunk[8] = (chunk[8] ?? 0) & ~0b1100;
      parts.push(chunk);
    }
    offset = end;
  }
  const body = Buffer.concat(parts);
  const header = Buffer.from(buf.subarray(0, 12));
  header.writeUInt32LE(body.length + 4, 4);
  return Buffer.concat([header, body]);
}

/**
 * Removes metadata (location, camera, author, editing history) so only the
 * picture itself leaves the server. Unknown or damaged files are returned as they are.
 */
export function stripImageMetadata(buf: Buffer, type: SniffedImageType): Buffer {
  try {
    if (type === 'image/jpeg') return stripJpeg(buf);
    if (type === 'image/png') return stripPng(buf);
    if (type === 'image/webp') return stripWebp(buf);
  } catch {
    // A malformed file: the AI provider will reject it if it cannot be read.
  }
  return buf;
}
