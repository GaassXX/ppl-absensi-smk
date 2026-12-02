// Pemeriksaan awal (optimistic) sebelum halaman dirender: hanya membaca cookie, tanpa database.
// Pemeriksaan sebenarnya tetap dilakukan di server lewat `requireRole` (src/lib/dal.ts).
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/jwt";
import { ACCOUNT_PATH, ROLE_HOME, roleForPath } from "@/lib/roles";

/** Header yang dikirim Next.js saat tombol form memanggil Server Action. */
const SERVER_ACTION_HEADER = "next-action";

export async function proxy(request: NextRequest) {
  // Server Action dikirim sebagai POST ke halaman yang sedang dibuka. Jika dialihkan di sini,
  // browser menerima HTML halaman login, bukan balasan action, dan Next.js menampilkan
  // "An unexpected response was received from the server" (PU-01). Jadi action dibiarkan lewat:
  // setiap action memeriksa sesi sendiri lewat `requireRole`, dan `redirect()` di dalamnya
  // (misalnya ke /login) ditangani Next.js dengan benar.
  if (request.headers.has(SERVER_ACTION_HEADER)) return NextResponse.next();

  const { pathname } = request.nextUrl;
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/") {
    const target = session ? ROLE_HOME[session.role] : "/login";
    return NextResponse.redirect(new URL(target, request.url));
  }

  // Halaman akun boleh dibuka semua peran, asal sudah login.
  if (pathname === ACCOUNT_PATH || pathname.startsWith(`${ACCOUNT_PATH}/`)) {
    return session ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
  }

  const requiredRole = roleForPath(pathname);
  if (!requiredRole) return NextResponse.next();

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (session.role !== requiredRole) {
    return NextResponse.redirect(new URL(ROLE_HOME[session.role], request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/akun/:path*", "/admin/:path*", "/guru/:path*", "/siswa/:path*", "/orang-tua/:path*", "/bk/:path*"],
};
