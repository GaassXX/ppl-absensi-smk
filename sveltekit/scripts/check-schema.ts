// `npm run db:check-schema` (MG-04): memastikan src/lib/server/schema.ts sama dengan struktur database di
// DATABASE_URL (dari environment atau ../.env). Jika berbeda, migrasinya belum dibuat (`npm run db:generate`)
// atau belum dijalankan di database itu (`npm run db:migrate`).
//
// Caranya menjalankan `drizzle-kit push --explain`, yang hanya menampilkan rencana perubahan tanpa
// mengubah database (aturan 9 di docs/6-migrasi-sveltekit.md). Skema dianggap sama jika rencananya kosong,
// kecuali satu hal yang memang tidak bisa ditulis di skema Drizzle: EXCLUDE pada riwayat kelas.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** Perubahan yang sengaja dibiarkan (lihat komentar `classEnrollments` di schema.ts). */
const KNOWN = [
  {
    type: "drop_index",
    name: "class_enrollments_no_overlap",
    reason:
      "EXCLUDE riwayat kelas dibaca drizzle-kit sebagai index biasa; SQL-nya di migrasi manual 20261205222515_aturan_manual",
  },
];

type Statement = { type: string; [key: string]: unknown };
type Explain = { status: string; statements?: Statement[] };

/** Nama objek database yang diubah sebuah rencana, misalnya nama index atau tabel. */
function objectName(statement: Statement) {
  for (const value of Object.values(statement)) {
    if (typeof value === "object" && value !== null && "name" in value) return String(value.name);
  }
  return "";
}

const drizzleKit = fileURLToPath(new URL("../node_modules/drizzle-kit/bin.js", import.meta.url));
const output = execFileSync(process.execPath, [drizzleKit, "push", "--explain", "--output", "json"], {
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
});

let result: Explain;
try {
  result = JSON.parse(output) as Explain;
} catch {
  console.error(output);
  throw new Error("Hasil drizzle-kit tidak bisa dibaca sebagai JSON.");
}
if (result.status !== "ok") {
  console.error(JSON.stringify(result, null, 2));
  process.exit(1);
}

const statements = result.statements ?? [];
const known = statements.filter((s) => KNOWN.some((k) => k.type === s.type && k.name === objectName(s)));
const unexpected = statements.filter((s) => !known.includes(s));

for (const statement of known) {
  const rule = KNOWN.find((k) => k.name === objectName(statement));
  console.log(`Dilewati: ${statement.type} ${objectName(statement)} (${rule?.reason})`);
}

if (unexpected.length > 0) {
  console.error(`\nSkema Drizzle BERBEDA dengan database: ${unexpected.length} perubahan.`);
  for (const statement of unexpected) console.error(`- ${statement.type} ${objectName(statement)}`);
  console.error(
    "\nJika schema.ts baru diubah, buat migrasinya: npm run db:generate -- --name <nama-perubahan>." +
      "\nJika migrasinya sudah ada, jalankan: npm run db:migrate. Rincian SQL-nya: npx drizzle-kit push --explain",
  );
  process.exit(1);
}

console.log("Skema Drizzle sama dengan database.");
