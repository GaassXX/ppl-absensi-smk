// Komponen bersama untuk halaman daftar data master.
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, Pencil, Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { selectClassName } from "@/lib/styles";

export function AddButton({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={buttonVariants()}>
      <Plus aria-hidden />
      {label}
    </Link>
  );
}

export function EditLink({ href }: { href: string }) {
  return (
    <Link href={href} className={buttonVariants({ variant: "outline", size: "sm" })}>
      <Pencil aria-hidden />
      Ubah
    </Link>
  );
}

export function StatusBadge({ active }: { active: boolean }) {
  return active ? <Badge variant="success">Aktif</Badge> : <Badge variant="destructive">Nonaktif</Badge>;
}

export type SearchFilter = {
  name: string;
  value?: string;
  label: string;
  options: (string | { value: string; label: string })[];
  /** Teks pilihan kosong; default "<label>: semua". `null` jika filter selalu terisi. */
  allLabel?: string | null;
};

/** Form pencarian memakai GET, sehingga hasil pencarian bisa di-bookmark dan dibagikan. */
export function SearchBar({
  q,
  placeholder,
  filter,
  filters = filter ? [filter] : [],
  hidden,
}: {
  q?: string;
  placeholder: string;
  filter?: SearchFilter;
  filters?: SearchFilter[];
  /** Parameter lain yang ikut dikirim, misalnya tahun ajaran yang sedang dibuka. */
  hidden?: Record<string, string>;
}) {
  return (
    <form method="get" className="mb-4 flex flex-wrap gap-2" role="search">
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="relative min-w-48 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} className="pl-9" />
      </div>
      {filters.map((f) => (
        <select key={f.name} name={f.name} defaultValue={f.value ?? ""} aria-label={f.label} className={`${selectClassName} w-auto`}>
          {f.allLabel !== null && <option value="">{f.allLabel ?? `${f.label}: semua`}</option>}
          {f.options.map((o) => {
            const { value, label } = typeof o === "string" ? { value: o, label: o } : o;
            return (
              <option key={value} value={value}>
                {label}
              </option>
            );
          })}
        </select>
      ))}
      <button type="submit" className={buttonVariants({ variant: "outline" })}>
        Cari
      </button>
    </form>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-12 text-center text-sm text-muted-foreground">
        {children}
      </td>
    </tr>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-primary md:mb-2 md:min-h-8"
    >
      <ChevronLeft className="size-4" aria-hidden />
      {label}
    </Link>
  );
}
