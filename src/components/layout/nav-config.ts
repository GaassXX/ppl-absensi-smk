import {
  BookOpenCheck,
  BarChart3,
  CalendarRange,
  ClipboardList,
  FileText,
  History,
  QrCode,
  CalendarDays,
  GraduationCap,
  HeartHandshake,
  House,
  LayoutDashboard,
  MapPin,
  School,
  Settings,
  ShieldAlert,
  Trophy,
  UserRoundCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/generated/prisma/enums";

/** Fitur tambahan yang membuat menu tertentu muncul, misalnya guru yang menjadi wali kelas. */
export type NavFeature = "homeroom";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Menu hanya tampil jika pengguna memiliki fitur ini. */
  requires?: NavFeature;
};

// Tambahkan menu baru di sini saat halamannya dibuat.
export const NAV_ITEMS: Record<Role, NavItem[]> = {
  ADMIN: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/siswa", label: "Siswa", icon: GraduationCap },
    { href: "/admin/guru", label: "Guru", icon: BookOpenCheck },
    { href: "/admin/wali-kelas", label: "Wali Kelas", icon: School },
    { href: "/admin/bk", label: "Konselor BK", icon: HeartHandshake },
    { href: "/admin/orang-tua", label: "Orang Tua", icon: Users },
    { href: "/admin/jadwal", label: "Jadwal", icon: CalendarDays },
    { href: "/admin/kalender", label: "Kalender", icon: CalendarRange },
    { href: "/admin/lokasi", label: "Lokasi Sekolah", icon: MapPin },
    { href: "/admin/izin", label: "Izin & Sakit", icon: FileText },
    { href: "/admin/dispensasi", label: "Dispensasi", icon: Trophy },
    { href: "/admin/laporan", label: "Laporan", icon: BarChart3 },
    { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings },
  ],
  TEACHER: [
    { href: "/guru", label: "Beranda", icon: House },
    { href: "/guru/sesi", label: "Riwayat Sesi", icon: ClipboardList },
    { href: "/guru/kelas", label: "Kelas Saya", icon: School, requires: "homeroom" },
    { href: "/guru/izin", label: "Izin", icon: FileText, requires: "homeroom" },
    { href: "/guru/dispensasi", label: "Dispensasi", icon: Trophy },
  ],
  STUDENT: [
    { href: "/siswa", label: "Beranda", icon: House },
    { href: "/siswa/absen", label: "Absen", icon: QrCode },
    { href: "/siswa/riwayat", label: "Riwayat", icon: History },
    { href: "/siswa/izin", label: "Izin", icon: FileText },
  ],
  PARENT: [{ href: "/orang-tua", label: "Beranda", icon: House }],
  COUNSELOR: [
    { href: "/bk", label: "Perlu Perhatian", icon: ShieldAlert },
    { href: "/bk/rekap", label: "Rekap Kelas", icon: BarChart3 },
    { href: "/bk/catatan", label: "Catatan BK", icon: UserRoundCheck },
  ],
};

/** Menu yang terlihat oleh pengguna dengan fitur tertentu. */
export function visibleNavItems(role: Role, features: NavFeature[] = []) {
  return NAV_ITEMS[role].filter((item) => !item.requires || features.includes(item.requires));
}
