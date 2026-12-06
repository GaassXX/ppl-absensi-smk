// Logger aplikasi (pino), disalin dari src/lib/logger.ts. `import "server-only"` tidak perlu lagi:
// semua file di #lib/server/ otomatis ditolak SvelteKit jika terbawa ke kode browser.
import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "debug"),
});
