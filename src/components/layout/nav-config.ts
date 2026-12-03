import {
  BookOpen,
  BookOpenCheck,
  BarChart3,
  CalendarClock,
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
  /** Judul kelompok di sidebar (I4-10). Menu tanpa kelompok tampil paling bawah. */
  group?: string;
};

// Tambahkan menu baru di sini saat halamannya dibuat.
export const NAV_ITEMS: Record<Role, NavItem[]> = {
  ADMIN: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, group: "Kehadiran" },
    { href: "/admin/izin", label: "Izin & Sakit", icon: FileText, group: "Kehadiran" },
    { href: "/admin/dispensasi", label: "Dispensasi", icon: Trophy, group: "Kehadiran" },
    { href: "/admin/laporan", label: "Laporan", icon: BarChart3, group: "Kehadiran" },
    { href: "/admin/tahun-ajaran", label: "Tahun Ajaran", icon: CalendarClock, group: "Data Sekolah" },
    { href: "/admin/kelas", label: "Kelas", icon: School, group: "Data Sekolah" },
    { href: "/admin/mapel", label: "Mapel", icon: BookOpen, group: "Data Sekolah" },
    { href: "/admin/jadwal", label: "Jadwal", icon: CalendarDays, group: "Data Sekolah" },
    { href: "/admin/kalender", label: "Kalender", icon: CalendarRange, group: "Data Sekolah" },
    { href: "/admin/lokasi", label: "Lokasi Sekolah", icon: MapPin, group: "Data Sekolah" },
    { href: "/admin/siswa", label: "Siswa", icon: GraduationCap, group: "Pengguna" },
    { href: "/admin/guru", label: "Guru", icon: BookOpenCheck, group: "Pengguna" },
    { href: "/admin/bk", label: "Konselor BK", icon: HeartHandshake, group: "Pengguna" },
    { href: "/admin/orang-tua", label: "Orang Tua", icon: Users, group: "Pengguna" },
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
