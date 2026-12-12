// Menu per peran, disalin dari src/components/layout/nav-config.ts. Ikon diimpor satu per satu
// (`@lucide/svelte/icons/...`) supaya dev server tidak memuat seluruh pustaka ikon.
import type { Component } from "svelte";
import type { LucideProps } from "@lucide/svelte";
import BarChart3 from "@lucide/svelte/icons/bar-chart-3";
import BookOpen from "@lucide/svelte/icons/book-open";
import BookOpenCheck from "@lucide/svelte/icons/book-open-check";
import Briefcase from "@lucide/svelte/icons/briefcase";
import CalendarCheck from "@lucide/svelte/icons/calendar-check";
import CalendarClock from "@lucide/svelte/icons/calendar-clock";
import CalendarDays from "@lucide/svelte/icons/calendar-days";
import CalendarRange from "@lucide/svelte/icons/calendar-range";
import ClipboardList from "@lucide/svelte/icons/clipboard-list";
import FileText from "@lucide/svelte/icons/file-text";
import GraduationCap from "@lucide/svelte/icons/graduation-cap";
import HeartHandshake from "@lucide/svelte/icons/heart-handshake";
import History from "@lucide/svelte/icons/history";
import House from "@lucide/svelte/icons/house";
import LayoutDashboard from "@lucide/svelte/icons/layout-dashboard";
import MapPin from "@lucide/svelte/icons/map-pin";
import QrCode from "@lucide/svelte/icons/qr-code";
import School from "@lucide/svelte/icons/school";
import Settings from "@lucide/svelte/icons/settings";
import ShieldAlert from "@lucide/svelte/icons/shield-alert";
import Trophy from "@lucide/svelte/icons/trophy";
import UserRoundCheck from "@lucide/svelte/icons/user-round-check";
import Users from "@lucide/svelte/icons/users";
import type { Role } from "#lib/enums.js";

/** Fitur tambahan yang membuat menu tertentu muncul, misalnya guru yang menjadi wali kelas. */
export type NavFeature = "homeroom";

export type NavItem = {
  href: string;
  label: string;
  icon: Component<LucideProps>;
  /** Menu hanya tampil jika pengguna memiliki fitur ini. */
  requires?: NavFeature;
  /** Judul kelompok di sidebar (I4-10). Menu tanpa kelompok tampil paling bawah. */
  group?: string;
};

// Tambahkan menu baru di sini saat halamannya dibuat.
export const NAV_ITEMS: Record<Role, NavItem[]> = {
  ADMIN: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, group: "Kehadiran" },
    { href: "/admin/harian", label: "Absen Harian", icon: CalendarCheck, group: "Kehadiran" },
    { href: "/admin/izin", label: "Izin & Sakit", icon: FileText, group: "Kehadiran" },
    { href: "/admin/dispensasi", label: "Dispensasi", icon: Trophy, group: "Kehadiran" },
    { href: "/admin/pkl", label: "PKL", icon: Briefcase, group: "Kehadiran" },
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
    { href: "/guru/sesi", label: "Riwayat", icon: ClipboardList },
    { href: "/guru/kelas", label: "Kelas Saya", icon: School, requires: "homeroom" },
    { href: "/guru/izin", label: "Izin", icon: FileText, requires: "homeroom" },
    { href: "/guru/dispensasi", label: "Dispensasi", icon: Trophy, requires: "homeroom" },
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
