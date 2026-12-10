import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { crc32, deflateSync } from "node:zlib";
import { checkAttachment } from "./attachment-file";

type Part = number[] | string | Uint8Array;
const bytes = (...parts: Part[]) =>
  new Uint8Array(Buffer.concat(parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p)))));
const text = (b: Uint8Array) => Buffer.from(b).toString("latin1");

function cleaned(file: Uint8Array) {
  const result = checkAttachment(file);
  assert.ok(result.ok, `ditolak: ${result.ok ? "" : result.reason}`);
  return result.bytes;
}
const rejected = (file: Uint8Array) => {
  const result = checkAttachment(file);
  return result.ok ? "diterima" : result.reason;
};

// ---------------------------------------------------------------- JPG

/** Segmen JPG: penanda, panjang, isi. */
const seg = (marker: number, ...payload: Part[]) => {
  const body = bytes(...payload);
  return bytes([0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 0xff], body);
};
/** EXIF little endian berisi arah putar dan satu data lain (merk HP), seperti foto dari HP. */
const exifApp1 = (orientation: number) =>
  seg(
    0xe1,
    "Exif\0\0",
    [0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00], // "II", IFD di byte 8
    [0x02, 0x00], // dua data
    [0x0f, 0x01, 0x02, 0x00, 0x08, 0x00, 0x00, 0x00, 0x26, 0x00, 0x00, 0x00], // Make, ASCII, di byte 38
    [0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, orientation, 0x00, 0x00, 0x00], // Orientation
    [0x00, 0x00, 0x00, 0x00],
    "RAHASIA\0",
  );
const SOI = [0xff, 0xd8];
const EOI = [0xff, 0xd9];
const APP0 = seg(0xe0, "JFIF\0", [1, 1, 0, 0, 1, 0, 1, 0, 0]);
const APP2 = seg(0xe2, "ICC_PROFILE\0", [1, 1]);
const SOF = (width = 20, height = 10) => seg(0xc0, [8, height >> 8, height & 0xff, width >> 8, width & 0xff, 1, 1, 0x11, 0]);
const SOS = seg(0xda, [1, 1, 0, 0, 63, 0]);
const SCAN = [0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56]; // data gambar, termasuk FF00 dan penanda RST
/** APP1 baru yang dibuat server: hanya arah putar. */
const ORIENTATION_6 = seg(
  0xe1,
  "Exif\0\0",
  [0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, 0x00, 0x01],
  [0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, 0x06, 0x00, 0x00],
  [0x00, 0x00, 0x00, 0x00],
);

describe("checkAttachment: JPG", () => {
  test("EXIF, XMP, komentar, dan data sesudah gambar dibuang; arah putar dan profil warna tetap", () => {
    const photo = bytes(
      SOI,
      APP0,
      exifApp1(6),
      seg(0xe1, "http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>RAHASIA</x:xmpmeta>"),
      seg(0xfe, "RAHASIA komentar"),
      seg(0xed, "Photoshop 3.0\0RAHASIA"),
      APP2,
      SOF(),
      SOS,
      SCAN,
      EOI,
      "ftypmp42 RAHASIA video motion photo",
    );
    assert.deepEqual(cleaned(photo), bytes(SOI, APP0, ORIENTATION_6, APP2, SOF(), SOS, SCAN, EOI));
  });

  test("foto tanpa arah putar tidak diberi EXIF baru", () => {
    assert.deepEqual(cleaned(bytes(SOI, exifApp1(1), SOF(), SOS, SCAN, EOI)), bytes(SOI, SOF(), SOS, SCAN, EOI));
  });

  test("JPG progresif: segmen di antara scan tidak dianggap akhir gambar", () => {
    const progressive = bytes(SOI, SOF(), SOS, SCAN, seg(0xc4, [0, 1, 2]), SOS, SCAN, EOI, "sisa");
    assert.deepEqual(cleaned(progressive), bytes(SOI, SOF(), SOS, SCAN, seg(0xc4, [0, 1, 2]), SOS, SCAN, EOI));
  });

  test("file rusak atau palsu ditolak", () => {
    assert.equal(rejected(bytes([0xff, 0xd8, 0xff])), "broken"); // hanya tanda tangan
    assert.equal(rejected(bytes([0xff, 0xd8, 0xff, 0xe0], "<html><script>alert(1)</script>")), "broken");
    assert.equal(rejected(bytes(SOI, APP0, SOS, SCAN, EOI)), "broken"); // tanpa ukuran gambar
    assert.equal(rejected(bytes(SOI, SOF(0, 10), SOS, SCAN, EOI)), "broken"); // lebar 0
    assert.equal(rejected(bytes(SOI, SOF(), SOS)), "broken"); // tanpa data gambar
    assert.equal(rejected(bytes(SOI, [0xff, 0xe1, 0x7f, 0xff, 1, 2, 3])), "broken"); // panjang segmen melebihi file
  });
});

// ---------------------------------------------------------------- PNG

const chunk = (type: string, ...data: Part[]) => {
  const body = bytes(type, ...data);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(body.length - 4);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return bytes(head, body, crc);
};
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const IHDR = (width = 1) => chunk("IHDR", [0, 0, 0, width, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
const IDAT = chunk("IDAT", [0x78, 0x9c, 0x63, 0, 0, 0, 1, 0, 1]);
const IEND = chunk("IEND");

describe("checkAttachment: PNG", () => {
  test("teks, EXIF, dan waktu dibuang; arah putar disimpan ulang sebelum data gambar", () => {
    const exif = bytes(exifApp1(6)).subarray(10); // isi TIFF saja, tanpa penanda APP1 dan "Exif\0\0"
    const png = bytes(
      PNG_SIGNATURE,
      IHDR(),
      chunk("tEXt", "Comment\0RAHASIA"),
      chunk("eXIf", exif),
      chunk("tIME", [7, 234, 12, 10, 12, 0, 0]),
      IDAT,
      IEND,
      "RAHASIA sesudah IEND",
    );
    const orientation = bytes(ORIENTATION_6).subarray(10);
    assert.deepEqual(cleaned(png), bytes(PNG_SIGNATURE, IHDR(), chunk("eXIf", orientation), IDAT, IEND));
  });

  test("file rusak ditolak", () => {
    assert.equal(rejected(bytes(PNG_SIGNATURE)), "broken");
    assert.equal(rejected(bytes(PNG_SIGNATURE, IHDR(), IDAT)), "broken"); // terpotong, tanpa IEND
    assert.equal(rejected(bytes(PNG_SIGNATURE, IHDR(), IEND)), "broken"); // tanpa data gambar
    assert.equal(rejected(bytes(PNG_SIGNATURE, IDAT, IHDR(), IEND)), "broken"); // IHDR bukan yang pertama
    assert.equal(rejected(bytes(PNG_SIGNATURE, IHDR(0), IDAT, IEND)), "broken"); // lebar 0
  });
});

// ---------------------------------------------------------------- PDF

/** PDF kecil: objek-objek, lalu xref sederhana dan %%EOF. Pemeriksa tidak membaca xref. */
const pdf = (...objects: Part[]) =>
  bytes("%PDF-1.7\n", ...objects.flatMap((o, i) => [`${i + 1} 0 obj\n`, o, "\nendobj\n"]), "trailer\n<< /Root 1 0 R >>\n%%EOF\n");
const stream = (dict: string, body: Part) => bytes(`<< ${dict} >>\nstream\n`, body, "\nendstream");
const CATALOG = "<< /Type /Catalog /Pages 2 0 R >>";

describe("checkAttachment: PDF", () => {
  test("PDF biasa, termasuk link ke situs, diterima tanpa diubah", () => {
    const file = pdf(CATALOG, "<< /Type /Annot /Subtype /Link /A << /S /URI /URI (https://contoh.sch.id) >> >>");
    assert.deepEqual(cleaned(file), file);
  });

  test("data biner di stream gambar yang kebetulan berisi /JS tidak membuat PDF ditolak", () => {
    const file = pdf(CATALOG, stream("/Subtype /Image /Filter /FlateDecode", [0x00, 0x2f, 0x4a, 0x53, 0x20, 0xff]));
    assert.ok(checkAttachment(file).ok);
  });

  test("PDF berisi script, aksi membuka program, atau file sisipan ditolak", () => {
    const cases = [
      "<< /S /JavaScript /JS (app.alert(1)) >>",
      "<< /S /J#61vaScript /J#53 (app.alert(1)) >>", // nama disamarkan
      "<</S/JavaScript/JS(app.alert(1))>>", // tanpa spasi
      "<< /S /Launch /F (cmd.exe) >>",
      "<< /Names << /EmbeddedFiles 3 0 R >> >>",
      "<< /AcroForm << /XFA 3 0 R >> >>",
    ];
    for (const object of cases) assert.equal(rejected(pdf(CATALOG, object)), "active", object);
  });

  test("script di balik komentar atau string yang berisi % tetap ditemukan", () => {
    // Uji coba 10 Desember 2026: `%>>stream` di komentar dulu membuat objek di bawahnya dianggap isi stream.
    const behindComment = bytes(
      "%PDF-1.7\n%>>stream\n1 0 obj\n<< /Type /Catalog /OpenAction 2 0 R >>\nendobj\n",
      "2 0 obj\n<< /S /JavaScript /JS (app.alert(1)) >>\nendobj\n%endstream\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n",
    );
    assert.equal(rejected(behindComment), "active");
    // `%` di dalam string bukan awal komentar, jadi sisa barisnya tetap diperiksa.
    assert.equal(rejected(pdf(CATALOG, "<< /T (diskon 100%) /S /JavaScript /JS (app.alert(1)) >>")), "active");
  });

  test("tulisan /JS di dalam string (misalnya alamat situs) bukan script", () => {
    const file = pdf(CATALOG, "<< /S /URI /URI (https://contoh.sch.id/JS/surat \\(1\\).pdf) >>");
    assert.ok(checkAttachment(file).ok);
  });

  test("string tanpa akhir, atau object stream yang berisi stream, ditolak sebagai rusak", () => {
    assert.equal(rejected(pdf(CATALOG, "<< /Title (tanpa kurung tutup >>")), "broken");
    const nested = deflateSync(Buffer.from("3 0 << /Length 3 >>\nstream\nabc\nendstream"));
    assert.equal(rejected(pdf(CATALOG, stream("/Type /ObjStm /N 1 /First 4 /Filter /FlateDecode", nested))), "broken");
  });

  test("script yang disembunyikan di object stream terkompresi tetap ditemukan", () => {
    const hidden = deflateSync(Buffer.from("3 0 << /S /JavaScript /JS (app.alert(1)) >>"));
    assert.equal(rejected(pdf(CATALOG, stream("/Type /ObjStm /N 1 /First 4 /Filter /FlateDecode", hidden))), "active");
    const harmless = deflateSync(Buffer.from("3 0 << /Type /Font >>"));
    assert.ok(checkAttachment(pdf(CATALOG, stream("/Type /ObjStm /N 1 /First 4 /Filter /FlateDecode", harmless))).ok);
  });

  test("PDF rusak, atau object stream yang tidak bisa diperiksa, ditolak", () => {
    assert.equal(rejected(bytes("%PDF-1.7\n", CATALOG)), "broken"); // tanpa %%EOF
    assert.equal(rejected(pdf(CATALOG, stream("/Type /ObjStm /Filter /ASCIIHexDecode", "4142>"))), "broken");
    assert.equal(rejected(pdf(CATALOG, stream("/Type /ObjStm /Filter /FlateDecode", "bukan zlib"))), "broken");
    assert.equal(rejected(bytes("%PDF-1.7\n1 0 obj\n<< >>\nstream\nabc %%EOF")), "broken"); // stream tanpa akhir
  });

  test("metadata foto JPG di dalam PDF dikosongkan tanpa mengubah panjang file", () => {
    const photo = bytes(SOI, APP0, exifApp1(6), SOF(), SOS, SCAN, EOI);
    const file = pdf(CATALOG, stream("/Subtype /Image /Filter /DCTDecode", photo));
    const result = cleaned(file);
    assert.equal(result.length, file.length);
    assert.ok(text(file).includes("RAHASIA"));
    assert.ok(!text(result).includes("RAHASIA"));
    assert.ok(text(result).includes("JFIF")); // APP0 tetap
  });
});

test("checkAttachment: bukan JPG, PNG, atau PDF", () => {
  assert.equal(rejected(bytes("<svg onload=alert(1)>")), "type");
  assert.equal(rejected(bytes()), "type");
});
