// I4-16: memeriksa dan membersihkan isi file lampiran sebelum disimpan. Tanpa database, supaya bisa diuji unit test.
//
// - Struktur file diperiksa, bukan hanya beberapa byte pertama, sehingga file rusak atau palsu ditolak.
// - Data tersembunyi di foto dibuang: EXIF (lokasi GPS, jenis HP, waktu), XMP, IPTC, komentar, dan data yang
//   ditempel setelah akhir gambar (misalnya video "motion photo"). Arah putar foto tetap disimpan, supaya foto dari
//   HP tidak tampil miring. Foto JPG di dalam PDF ikut dibersihkan.
// - PDF yang berisi JavaScript atau file sisipan ditolak. Surat izin dan surat dokter tidak pernah membutuhkannya.
//   Header Content-Security-Policy tidak cukup: dicoba 10 Desember 2026, Chrome tetap menjalankan JavaScript di
//   PDF walaupun diberi `sandbox`. Pemeriksaan ini menahan PDF biasa yang berisi script, bukan PDF yang sengaja
//   dirakit untuk mengelabui pemeriksa. Sisanya ditahan browser: script di PDF berjalan terpisah dari situs ini,
//   jadi tidak bisa membaca cookie login.
import { crc32, inflateSync } from "node:zlib";
import { detectAttachmentType, type AttachmentType } from "#lib/attendance/attachment-rules.js";

export type CheckedAttachment =
  | { ok: true; type: AttachmentType; bytes: Uint8Array }
  /** `type`: bukan JPG/PNG/PDF. `broken`: rusak atau tidak bisa dibaca. `active`: PDF berisi script atau sisipan. */
  | { ok: false; reason: "type" | "broken" | "active" };

const BROKEN = { ok: false, reason: "broken" } as const;

/** Memeriksa isi file lampiran, lalu mengembalikan salinan yang sudah dibersihkan. */
export function checkAttachment(bytes: Uint8Array): CheckedAttachment {
  const type = detectAttachmentType(bytes);
  if (!type) return { ok: false, reason: "type" };
  if (type.ext === "pdf") return checkPdf(bytes, type);
  const clean = type.ext === "jpg" ? cleanJpeg(bytes) : cleanPng(bytes);
  return clean ? { ok: true, type, bytes: clean } : BROKEN;
}

const u16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u32 = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const ascii = (b: Uint8Array, from: number, to: number) => Buffer.from(b.subarray(from, to)).toString("latin1");

// ---------------------------------------------------------------- JPG

/** Satu segmen JPG: `start` di byte 0xFF penandanya, `end` sesudah segmen. */
type Segment = { marker: number; start: number; end: number };

/** Segmen dari sesudah SOI sampai SOS (awal data gambar), atau `null` jika susunannya rusak. */
function jpegSegments(b: Uint8Array): { segments: Segment[]; scanStart: number } | null {
  const segments: Segment[] = [];
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) {
      i++; // byte pengisi
      continue;
    }
    const end = i + 2 + u16(b, i + 2);
    if (end > b.length || end < i + 4) return null;
    segments.push({ marker, start: i, end });
    if (marker === 0xda) return { segments, scanStart: end };
    i = end;
  }
  return null;
}

/** Akhir gambar (sesudah penanda EOI). Tanpa EOI, file dipakai sampai habis, seperti yang dilakukan browser. */
function jpegEnd(b: Uint8Array, from: number) {
  let i = from;
  while (i + 1 < b.length) {
    const marker = b[i + 1];
    if (b[i] !== 0xff || marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) i += b[i] === 0xff ? 2 : 1;
    else if (marker === 0xff) i++;
    else if (marker === 0xd9) return i + 2;
    else if (i + 4 <= b.length)
      i += 2 + u16(b, i + 2); // segmen di antara scan (JPG progresif)
    else break;
  }
  return b.length;
}

/** SOF: segmen berisi ukuran gambar (semua C0 sampai CF, kecuali C4, C8, dan CC). */
const isSof = (marker: number) => marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);

/** APP0 (JFIF), APP2 (profil warna), dan APP14 (Adobe) dibutuhkan untuk warna yang benar; APPn lain dan komentar dibuang. */
const isMetadata = (marker: number) =>
  (marker >= 0xe0 && marker <= 0xef && ![0xe0, 0xe2, 0xee].includes(marker)) || marker === 0xfe;

/** Arah putar foto (1 sampai 8) dari data EXIF (format TIFF) mulai byte `t`, atau `null` jika tidak ada. */
function tiffOrientation(b: Uint8Array, t: number, end: number) {
  if (end - t < 8) return null;
  const le = b[t] === 0x49; // "II" = little endian, "MM" = big endian
  const r16 = (i: number) => (le ? b[i] | (b[i + 1] << 8) : u16(b, i));
  const r32 = (i: number) => (le ? (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0 : u32(b, i));
  const ifd = t + r32(t + 4);
  if (ifd + 2 > end) return null;
  for (let k = 0, count = r16(ifd); k < count; k++) {
    const entry = ifd + 2 + k * 12;
    if (entry + 12 > end) return null;
    if (r16(entry) === 0x0112) {
      const value = r16(entry + 8);
      return value >= 1 && value <= 8 ? value : null;
    }
  }
  return null;
}

/** Data EXIF baru (format TIFF) yang hanya berisi arah putar foto. */
const orientationTiff = (orientation: number) => [
  ...[0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08], // big endian, IFD pertama di byte 8
  ...[0x00, 0x01], // satu data
  ...[0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00], // Orientation, SHORT, 1 nilai
  ...[0x00, 0x00, 0x00, 0x00], // tidak ada IFD berikutnya
];

/** Arah putar dari segmen APP1 "Exif". */
const jpegOrientation = (b: Uint8Array, s: Segment) =>
  s.marker === 0xe1 && ascii(b, s.start + 4, s.start + 10) === "Exif\0\0" ? tiffOrientation(b, s.start + 10, s.end) : null;

/** Segmen APP1 baru: "Exif\0\0" lalu data TIFF berisi arah putar saja (panjang 34 byte). */
const orientationSegment = (orientation: number) =>
  Uint8Array.from([0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...orientationTiff(orientation)]);

function cleanJpeg(b: Uint8Array) {
  const parsed = jpegSegments(b);
  if (!parsed || parsed.scanStart >= b.length) return null;
  const sof = parsed.segments.find((s) => isSof(s.marker));
  if (!sof || sof.end - sof.start < 10 || u16(b, sof.start + 5) === 0 || u16(b, sof.start + 7) === 0) return null;

  const orientation = parsed.segments.map((s) => jpegOrientation(b, s)).find((o) => o !== null) ?? 1;
  const kept = parsed.segments.filter((s) => !isMetadata(s.marker)).map((s) => b.subarray(s.start, s.end));
  // JFIF (APP0) harus tepat sesudah SOI; arah putar diletakkan sesudahnya.
  const jfif = parsed.segments[0]?.marker === 0xe0 ? kept.splice(0, 1) : [];
  return new Uint8Array(
    Buffer.concat([
      b.subarray(0, 2),
      ...jfif,
      ...(orientation !== 1 ? [orientationSegment(orientation)] : []),
      ...kept,
      b.subarray(parsed.scanStart, jpegEnd(b, parsed.scanStart)),
    ]),
  );
}

/** Mengosongkan isi segmen metadata JPG di tempat (panjang file tetap), untuk foto di dalam PDF. */
function blankJpegMetadata(b: Uint8Array) {
  const parsed = jpegSegments(b);
  if (!parsed) return;
  for (const s of parsed.segments) if (isMetadata(s.marker)) b.fill(0, s.start + 4, s.end);
}

// ---------------------------------------------------------------- PNG

/** Chunk PNG berisi teks bebas, EXIF, atau waktu pembuatan. */
const PNG_METADATA = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);

/** Chunk PNG lengkap: panjang, jenis, isi, dan CRC. */
function pngChunk(type: string, data: number[]) {
  const body = Buffer.concat([Buffer.from(type, "latin1"), Buffer.from(data)]);
  const chunk = Buffer.alloc(body.length + 8);
  chunk.writeUInt32BE(data.length, 0);
  body.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(body), body.length + 4);
  return chunk;
}

function cleanPng(b: Uint8Array) {
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  let hasImage = false;
  let orientation = 1;
  for (let i = 8; i + 12 <= b.length;) {
    const end = i + 12 + u32(b, i);
    if (end > b.length) return null;
    const type = ascii(b, i + 4, i + 8);
    // IHDR harus paling awal, dengan lebar dan tinggi lebih dari 0.
    if (i === 8 && (type !== "IHDR" || u32(b, i) !== 13 || u32(b, i + 8) === 0 || u32(b, i + 12) === 0)) return null;
    if (type === "eXIf") orientation = tiffOrientation(b, i + 8, end - 4) ?? orientation;
    // Arah putar disimpan ulang sendirian, sebelum data gambar pertama (aturan PNG untuk eXIf).
    if (type === "IDAT" && !hasImage && orientation !== 1) parts.push(pngChunk("eXIf", orientationTiff(orientation)));
    if (type === "IDAT") hasImage = true;
    if (!PNG_METADATA.has(type)) parts.push(b.subarray(i, end));
    if (type === "IEND") return hasImage ? new Uint8Array(Buffer.concat(parts)) : null; // data sesudah IEND dibuang
    i = end;
  }
  return null;
}

// ---------------------------------------------------------------- PDF

/** Kata kunci PDF untuk script, aksi yang membuka program atau mengirim data, dan file sisipan. */
const ACTIVE_NAMES = new Set([
  "JavaScript",
  "JS",
  "Launch",
  "EmbeddedFile",
  "EmbeddedFiles",
  "RichMedia",
  "XFA",
  "SubmitForm",
  "ImportData",
]);

/** Semua nama PDF (`/Nama`) dalam teks. `#4A` dalam nama berarti huruf "J", jadi diterjemahkan dulu. */
function pdfNames(text: string) {
  return [...text.matchAll(/\/([^\s\0/<>[\]()%{}]+)/g)].map((m) =>
    m[1].replace(/#([0-9a-fA-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))),
  );
}

/** Awal isi stream: kata `stream` sesudah kamus `>>`, lalu baris baru. */
const STREAM = /(?<=>>[\s\0]*)stream\r?\n/g;

/** ObjStm terkompresi paling besar yang dibuka, supaya file kecil tidak bisa memenuhi memori server. */
const MAX_INFLATED_BYTES = 16 * 1024 * 1024;

function checkPdf(b: Uint8Array, type: AttachmentType): CheckedAttachment {
  // Acrobat mensyaratkan penanda akhir %%EOF di 1024 byte terakhir.
  if (!ascii(b, Math.max(0, b.length - 1024), b.length).includes("%%EOF")) return BROKEN;
  const text = ascii(b, 0, b.length);
  const out = new Uint8Array(b);
  // Teks di luar stream ditambah isi object stream (ObjStm): di sanalah semua kamus PDF berada. Isi stream lain
  // (gambar, huruf) tidak diperiksa, karena data biner bisa kebetulan berisi "/JS".
  const dictionaries: string[] = [];
  let pos = 0;
  for (const m of text.matchAll(STREAM)) {
    if (m.index < pos) continue;
    const start = m.index + m[0].length;
    const end = text.indexOf("endstream", start);
    if (end < 0) return BROKEN;
    dictionaries.push(text.slice(pos, start));
    const names = pdfNames(text.slice(text.lastIndexOf("obj", m.index), m.index));
    if (names.includes("ObjStm")) {
      // Object stream di PDF biasa selalu dikompresi FlateDecode. Cara lain tidak bisa diperiksa, jadi ditolak.
      const filters = names.filter((n) => n.endsWith("Decode"));
      if (filters.some((f) => f !== "FlateDecode")) return BROKEN;
      try {
        const body = b.subarray(start, end);
        const inflated = filters.length > 0 ? inflateSync(body, { maxOutputLength: MAX_INFLATED_BYTES }) : body;
        dictionaries.push(ascii(inflated, 0, inflated.length));
      } catch {
        return BROKEN;
      }
    } else if (out[start] === 0xff && out[start + 1] === 0xd8 && out[start + 2] === 0xff) {
      blankJpegMetadata(out.subarray(start, end));
    }
    pos = end;
  }
  dictionaries.push(text.slice(pos));
  if (dictionaries.some((d) => pdfNames(d).some((n) => ACTIVE_NAMES.has(n)))) return { ok: false, reason: "active" };
  return { ok: true, type, bytes: out };
}
