"use client";

// Menampilkan pesan sukses dari setFlash() (src/lib/flash.ts) setelah redirect.
// Pesan tetap terlihat sampai ditutup atau pengguna pindah halaman, tidak hilang sendiri,
// supaya sempat dibaca dengan tenang.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CheckCircle2, X } from "lucide-react";
import { FLASH_COOKIE, parseFlash, type Flash } from "@/lib/flash-format";

function readCookie() {
  const prefix = `${FLASH_COOKIE}=`;
  const raw = document.cookie.split("; ").find((c) => c.startsWith(prefix));
  if (!raw) return null;
  try {
    return parseFlash(decodeURIComponent(raw.slice(prefix.length)));
  } catch {
    return null;
  }
}

function clearCookie() {
  document.cookie = `${FLASH_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

export function FlashMessage({ flash }: { flash: Flash | null }) {
  const pathname = usePathname();
  const [shown, setShown] = useState<(Flash & { pathname: string }) | null>(null);
  // Id pesan yang sudah tampil, agar tidak muncul lagi saat layout dirender ulang.
  const seen = useRef(new Set<string>());

  useEffect(() => {
    // Utamanya dari server (prop). Cadangan: cookie yang belum terbaca server.
    const next = [flash, readCookie()].find((f) => f && !seen.current.has(f.id));
    if (!next) return;
    seen.current.add(next.id);
    clearCookie();
    setShown({ ...next, pathname });
  }, [flash, pathname]);

  if (!shown || shown.pathname !== pathname) return null;
  return (
    <div
      role="status"
      className="mb-6 flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-base"
      data-testid="flash-message"
    >
      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
      <p className="flex-1 whitespace-pre-line">{shown.message}</p>
      <button
        type="button"
        onClick={() => setShown(null)}
        className="-m-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground md:size-9"
        aria-label="Tutup pesan"
      >
        <X className="size-5" aria-hidden />
      </button>
    </div>
  );
}
