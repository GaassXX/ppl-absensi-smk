"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { Role } from "@/generated/prisma/enums";
import { visibleNavItems, type NavFeature } from "./nav-config";

type Variant = "sidebar" | "top" | "bottom";

function isActive(pathname: string, href: string, rootHref: string) {
  // Menu beranda hanya aktif jika path persis sama, menu lain juga aktif untuk sub-halaman.
  if (href === rootHref) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ role, variant, features }: { role: Role; variant: Variant; features?: NavFeature[] }) {
  const pathname = usePathname();
  const items = visibleNavItems(role, features);
  const rootHref = items[0]?.href ?? "/";

  return (
    <nav
      aria-label="Navigasi utama"
      className={cn(
        variant === "sidebar" && "flex flex-col gap-1",
        variant === "top" && "flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]",
        variant === "bottom" && "grid auto-cols-fr grid-flow-col",
      )}
    >
      {items.map(({ href, label, icon: Icon, group }, index) => {
        const active = isActive(pathname, href, rootHref);
        // Judul kelompok di sidebar (I4-10): muncul saat kelompok berganti. Menu tanpa kelompok
        // (Pengaturan) cukup diberi garis pemisah.
        const previousGroup = index > 0 ? items[index - 1].group : undefined;
        const groupChanged = variant === "sidebar" && group !== previousGroup;
        const heading = !groupChanged ? null : group ? (
          <p className={cn("px-3 pb-1 text-sm font-semibold text-muted-foreground", index > 0 && "pt-4")} aria-hidden>
            {group}
          </p>
        ) : (
          <hr className="mx-3 my-3 border-border" aria-hidden />
        );
        const link = (
          <Link
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group/nav flex items-center text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
              variant === "sidebar" && [
                "relative gap-3 rounded-lg px-3 py-2",
                active ? "bg-accent font-semibold text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              ],
              variant === "top" && [
                "shrink-0 gap-2 rounded-full px-3 py-1.5",
                active ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25" : "bg-muted text-muted-foreground hover:text-foreground",
              ],
              variant === "bottom" && [
                "flex-col gap-1 rounded-lg py-2 text-center text-xs leading-tight",
                active ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
              ],
            )}
          >
            {variant === "bottom" ? (
              <span
                className={cn(
                  "flex h-7 w-14 items-center justify-center rounded-full transition-colors",
                  active ? "bg-accent text-accent-foreground" : "group-hover/nav:bg-muted",
                )}
              >
                <Icon className="size-5" aria-hidden />
              </span>
            ) : (
              <Icon className={cn("size-4", variant === "sidebar" && active && "text-primary")} aria-hidden />
            )}
            {label}
            {variant === "sidebar" && active && (
              <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-primary" aria-hidden />
            )}
          </Link>
        );
        return (
          <Fragment key={href}>
            {heading}
            {link}
          </Fragment>
        );
      })}
    </nav>
  );
}
