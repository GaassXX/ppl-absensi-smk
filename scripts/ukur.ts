// Pengukuran sebelum dan sesudah migrasi (MG-01, diulang di MG-19 dengan skrip yang sama; lihat
// docs/arsip/migrasi-sveltekit.md bagian 10 dan 12). Hanya untuk Linux dengan systemd.
//
// Pemakaian, dari folder utama. Tutup dev server dan aplikasi berat lain dulu, supaya hasilnya bisa dibandingkan.
//   bun scripts/ukur.ts dev svelte    dev server: waktu siap, 10 halaman pertama kali, puncak RAM
//   bun scripts/ukur.ts prod svelte   build, lalu 4 pengguna membuka semua halamannya bersamaan
// Opsi: --batas=8G  batas RAM server dan build (bawaan 8G). Swap selalu dimatikan untuk prosesnya.
//
// Aplikasi Next.js dihapus di MG-18. Untuk mengukurnya (MG-01), pakai commit ba8ba77, yang masih berisi kedua
// aplikasi dan versi skrip ini yang bisa mengukur `next`. Langkahnya di docs/arsip/migrasi-sveltekit.md bagian 10.
//
// Cara kerja:
// - Server dan build dijalankan di dalam "scope" systemd (`systemd-run --scope`), seperti aturan 7 di dokumen.
//   Pemakaian RAM seluruh prosesnya (bun, Node.js, worker) dibaca dari cgroup scope itu.
// - Dua angka RAM dicatat:
//   - anon: memori yang benar-benar dipakai program. Angka inilah yang membuat PC kehabisan RAM.
//   - MemoryPeak: anon ditambah cache file yang dibaca dan ditulis program. Cache bisa dibuang sistem kapan saja,
//     jadi angkanya ikut naik turun dengan batas RAM dan isi cache saat itu.
// - Cache build (.svelte-kit/, build/, node_modules/.vite) dihapus dulu, supaya setiap pengukuran mulai dari keadaan
//   yang sama.
// - Data diambil dari database khusus `absensi_ukur` yang dibuat ulang dari migrasi dan seed setiap kali.
//   Database development tidak disentuh. Isinya sama persis dengan buatan migrasi dan seed Prisma (dibuktikan di MG-17).
// - Hasilnya ditampilkan dan disimpan ke backups/ukur-<aplikasi>-<mode>-<waktu>.json.
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "@playwright/test";
import { Client } from "pg";

// .env dibaca tanpa menimpa environment yang sudah ada.
if (existsSync(".env")) process.loadEnvFile(".env");

type AppName = "svelte";
type Mode = "dev" | "prod";

const PORT = 3300;
const BASE_URL = `http://localhost:${PORT}`;
const PASSWORD = "password123"; // password akun seed

// Nama "svelte" dipertahankan supaya nama file hasilnya sama dengan pengukuran sebelum MG-18.
const APPS: Record<AppName, { dir: string; caches: string[]; dev: string; build: string; start: string; output: string }> = {
  svelte: {
    dir: ".",
    caches: [".svelte-kit", "build", "node_modules/.vite"],
    dev: `bun run dev -- --port ${PORT} --strictPort`,
    build: "bun run build",
    start: "bun run start",
    output: "build",
  },
};

/** 10 halaman yang dibuka Admin setelah login di mode dev. Halaman yang sama dipakai di MG-19. */
const DEV_PAGES = [
  "/admin/siswa",
  "/admin/guru",
  "/admin/orang-tua",
  "/admin/kelas",
  "/admin/mapel",
  "/admin/jadwal",
  "/admin/kalender",
  "/admin/lokasi",
  "/admin/laporan",
  "/admin/pengaturan",
];

/** Semua halaman tanpa [id] untuk setiap pengguna simulasi di mode production. */
const USERS = [
  {
    username: "admin",
    pages: [
      "/admin",
      "/admin/siswa",
      "/admin/siswa/baru",
      "/admin/siswa/impor",
      "/admin/guru",
      "/admin/guru/baru",
      "/admin/orang-tua",
      "/admin/orang-tua/baru",
      "/admin/bk",
      "/admin/bk/baru",
      "/admin/tahun-ajaran",
      "/admin/tahun-ajaran/baru",
      "/admin/kelas",
      "/admin/kelas/baru",
      "/admin/kelas/tambah-banyak",
      "/admin/kelas/jurusan",
      "/admin/kelas/kenaikan",
      "/admin/mapel",
      "/admin/mapel/baru",
      "/admin/jadwal",
      "/admin/jadwal/baru",
      "/admin/jadwal/salin",
      "/admin/kalender",
      "/admin/kalender/baru",
      "/admin/lokasi",
      "/admin/lokasi/baru",
      "/admin/izin",
      "/admin/dispensasi",
      "/admin/laporan",
      "/admin/pengaturan",
      "/akun",
    ],
  },
  { username: "guru1", pages: ["/guru", "/guru/sesi", "/guru/kelas", "/guru/izin", "/guru/dispensasi", "/akun"] },
  { username: "2024001", pages: ["/siswa", "/siswa/absen", "/siswa/izin", "/siswa/riwayat", "/akun"] },
  { username: "ortu1", pages: ["/orang-tua", "/akun"] },
];

// ---------- Alat bantu ----------

const seconds = (ms: number) => Math.round(ms / 10) / 100;
const gb = (bytes: number) => Math.round(bytes / 1e7) / 100;
const mb = (bytes: number) => Math.round(bytes / 1e6);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function folderBytes(dir: string) {
  if (!existsSync(dir)) return 0;
  return Number(execFileSync("du", ["-sb", dir], { encoding: "utf8" }).split("\t")[0]);
}

function measurementDatabaseUrl() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diisi di .env");
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = "/absensi_ukur";
  return url.toString();
}

/** Membuat ulang database absensi_ukur dari migrasi dan seed, sama dengan e2e/global-setup.ts. */
async function resetDatabase(url: string) {
  const admin = new URL(url);
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  await client.query("DROP DATABASE IF EXISTS absensi_ukur WITH (FORCE)");
  await client.query("CREATE DATABASE absensi_ukur");
  await client.end();
  const env = { ...process.env, DATABASE_URL: url };
  execFileSync("bun", ["run", "db:migrate"], { env, stdio: "ignore" });
  execFileSync("bun", ["run", "db:seed"], { env, stdio: "ignore" });
}

/** Proses di dalam scope systemd, beserta pembaca pemakaian RAM-nya. */
class Scope {
  readonly unit: string;
  readonly child: ChildProcess;
  readonly exited: Promise<number | null>;
  private log: string[] = [];
  private cgroup?: string;
  private timer: NodeJS.Timeout;
  /** Puncak memori anon dari pembacaan setiap 250 ms. */
  peakAnon = 0;
  peakTotal = 0;

  constructor(name: string, command: string, cwd: string, env: NodeJS.ProcessEnv, limit: string) {
    this.unit = `ukur-${name}-${Date.now()}`;
    // Di akhir perintah, shell (masih di dalam scope) mencetak memory.peak yang tepat sebelum scope hilang.
    const script = `${command}; status=$?; echo "UKUR_PEAK=$(cat "/sys/fs/cgroup$(cut -d: -f3 /proc/self/cgroup)/memory.peak")"; exit $status`;
    this.child = spawn(
      "systemd-run",
      [
        "--user",
        "--scope",
        "--quiet",
        `--unit=${this.unit}`,
        "-p",
        `MemoryMax=${limit}`,
        "-p",
        "MemorySwapMax=0",
        "--",
        "bash",
        "-c",
        script,
      ],
      { cwd, env, stdio: ["ignore", "pipe", "pipe"] },
    );
    const collect = (chunk: Buffer) => {
      for (const line of chunk.toString().split("\n")) {
        const peak = /^UKUR_PEAK=(\d+)$/.exec(line.trim());
        if (peak) this.peakTotal = Math.max(this.peakTotal, Number(peak[1]));
        else if (line.trim()) this.log.push(line);
      }
      this.log = this.log.slice(-40);
    };
    this.child.stdout!.on("data", collect);
    this.child.stderr!.on("data", collect);
    this.exited = new Promise((resolve) => this.child.on("exit", (code) => resolve(code)));
    this.timer = setInterval(() => this.sample(), 250);
  }

  private sample() {
    try {
      this.cgroup ??=
        "/sys/fs/cgroup" +
        execFileSync("systemctl", ["--user", "show", `${this.unit}.scope`, "-p", "ControlGroup", "--value"], {
          encoding: "utf8",
        }).trim();
      const anon = Number(/^anon (\d+)$/m.exec(readFileSync(`${this.cgroup}/memory.stat`, "utf8"))?.[1] ?? 0);
      this.peakAnon = Math.max(this.peakAnon, anon);
      this.peakTotal = Math.max(this.peakTotal, Number(readFileSync(`${this.cgroup}/memory.peak`, "utf8")));
    } catch {
      // Scope belum dibuat atau sudah selesai.
    }
  }

  /** Menunggu perintah selesai (untuk build). */
  async finish() {
    const code = await this.exited;
    clearInterval(this.timer);
    if (code !== 0) throw new Error(`Perintah gagal (kode ${code}):\n${this.log.join("\n")}`);
  }

  /** Menghentikan server beserta semua prosesnya. */
  async stop() {
    this.sample();
    clearInterval(this.timer);
    try {
      execFileSync("systemctl", ["--user", "stop", `${this.unit}.scope`], { stdio: "ignore" });
    } catch {
      // Sudah berhenti.
    }
    await this.exited;
  }

  tail() {
    return this.log.join("\n");
  }
}

/** Menunggu sampai halaman login bisa dibuka. Mengembalikan lama tunggunya. */
async function waitForLogin(scope: Scope, startedAt: number) {
  while (performance.now() - startedAt < 300_000) {
    if (scope.child.exitCode !== null) throw new Error(`Server berhenti sebelum siap:\n${scope.tail()}`);
    try {
      const response = await fetch(`${BASE_URL}/login`, { redirect: "manual" });
      if (response.status === 200) return performance.now() - startedAt;
    } catch {
      // Belum menerima koneksi.
    }
    await sleep(200);
  }
  throw new Error(`Server tidak siap dalam 5 menit:\n${scope.tail()}`);
}

async function login(page: Page, username: string) {
  await page.goto(`${BASE_URL}/login`);
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL((url) => url.pathname !== "/login");
}

/** Membuka satu halaman sampai selesai dimuat. Mengembalikan lamanya dalam milidetik. */
async function open(page: Page, path: string) {
  const startedAt = performance.now();
  const response = await page.goto(`${BASE_URL}${path}`, { waitUntil: "load" });
  const elapsed = performance.now() - startedAt;
  if (!response?.ok() || new URL(page.url()).pathname !== path) {
    throw new Error(`${path} gagal dibuka (status ${response?.status()}, berakhir di ${page.url()})`);
  }
  return elapsed;
}

function ensurePortFree() {
  const listening = execFileSync("ss", ["-ltnH", `sport = :${PORT}`], { encoding: "utf8" }).trim();
  if (listening) throw new Error(`Port ${PORT} sedang dipakai. Hentikan servernya dulu.`);
}

// ---------- Pengukuran ----------

async function measureDev(app: AppName, env: NodeJS.ProcessEnv, limit: string, browser: Browser) {
  const config = APPS[app];
  const startedAt = performance.now();
  const scope = new Scope(`dev-${app}`, config.dev, config.dir, env, limit);
  try {
    const ready = await waitForLogin(scope, startedAt);
    const page = await browser.newPage();
    page.setDefaultTimeout(300_000);
    const loginStart = performance.now();
    await login(page, "admin");
    const loginTime = performance.now() - loginStart;
    const pages: Record<string, number> = {};
    for (const path of DEV_PAGES) pages[path] = seconds(await open(page, path));
    await page.close();
    await scope.stop();
    const totalPages = Object.values(pages).reduce((sum, value) => sum + value, 0);
    return {
      "Dev server siap, /login terbuka (detik)": seconds(ready),
      "Login sampai beranda admin (detik)": seconds(loginTime),
      "10 halaman pertama kali, total (detik)": Math.round(totalPages * 100) / 100,
      "Puncak RAM anon (GB)": gb(scope.peakAnon),
      "Puncak RAM MemoryPeak (GB)": gb(scope.peakTotal),
      "Ukuran folder cache setelah dev (MB)": mb(config.caches.reduce((sum, dir) => sum + folderBytes(dir), 0)),
      "Per halaman (detik)": pages,
    };
  } finally {
    await scope.stop();
  }
}

async function measureProd(app: AppName, env: NodeJS.ProcessEnv, limit: string, browser: Browser) {
  const config = APPS[app];
  const buildStart = performance.now();
  const build = new Scope(`build-${app}`, config.build, config.dir, env, limit);
  await build.finish();
  const buildTime = performance.now() - buildStart;

  const startedAt = performance.now();
  const scope = new Scope(`prod-${app}`, config.start, config.dir, env, limit);
  try {
    const ready = await waitForLogin(scope, startedAt);
    // Empat pengguna bersamaan, masing-masing di jendela browser sendiri (cookie terpisah).
    const results = await Promise.all(
      USERS.map(async (user) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        page.setDefaultTimeout(120_000);
        const userStart = performance.now();
        await login(page, user.username);
        for (const path of user.pages) await open(page, path);
        const elapsed = performance.now() - userStart;
        await context.close();
        return [`${user.username} (${user.pages.length} halaman)`, seconds(elapsed)] as const;
      }),
    );
    await scope.stop();
    return {
      "Waktu build (detik)": seconds(buildTime),
      "Puncak RAM build, anon (GB)": gb(build.peakAnon),
      "Puncak RAM build, MemoryPeak (GB)": gb(build.peakTotal),
      "Ukuran hasil build (MB)": mb(folderBytes(config.output)),
      "Server siap, /login terbuka (detik)": seconds(ready),
      "Puncak RAM server 4 pengguna, anon (GB)": gb(scope.peakAnon),
      "Puncak RAM server 4 pengguna, MemoryPeak (GB)": gb(scope.peakTotal),
      "Lama setiap pengguna membuka semua halamannya (detik)": Object.fromEntries(results),
    };
  } finally {
    await scope.stop();
  }
}

async function main() {
  const [mode, app] = process.argv.slice(2).filter((arg) => !arg.startsWith("--")) as [Mode, AppName];
  const limit = process.argv.find((arg) => arg.startsWith("--batas="))?.slice("--batas=".length) ?? "8G";
  if ((app as string) === "next") {
    throw new Error(
      "Aplikasi Next.js sudah dihapus (MG-18). Ukur dari commit ba8ba77, lihat docs/arsip/migrasi-sveltekit.md bagian 10.",
    );
  }
  if (!["dev", "prod"].includes(mode) || !(app in APPS)) {
    throw new Error("Pemakaian: bun scripts/ukur.ts <dev|prod> svelte [--batas=8G]");
  }
  if (!existsSync("drizzle") || !existsSync("package.json")) throw new Error("Jalankan dari folder utama repo.");
  ensurePortFree();

  const url = measurementDatabaseUrl();
  console.log("Menyiapkan database absensi_ukur (migrasi dan seed)...");
  await resetDatabase(url);
  for (const dir of APPS[app].caches) rmSync(dir, { recursive: true, force: true });

  const env = { ...process.env, DATABASE_URL: url, PORT: String(PORT), ORIGIN: BASE_URL };
  console.log(`Mengukur ${app}, mode ${mode}, batas RAM ${limit}...`);
  const browser = await chromium.launch();
  try {
    const result = mode === "dev" ? await measureDev(app, env, limit, browser) : await measureProd(app, env, limit, browser);
    const record = { aplikasi: app, mode, batasRam: limit, waktu: new Date().toISOString(), hasil: result };
    mkdirSync("backups", { recursive: true });
    const file = `backups/ukur-${app}-${mode}-${record.waktu.replace(/[:.]/g, "-")}.json`;
    writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
    console.log(JSON.stringify(result, null, 2));
    console.log(`Disimpan di ${file}`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
