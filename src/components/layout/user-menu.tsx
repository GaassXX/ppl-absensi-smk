import Link from "next/link";
import { KeyRound, LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { Avatar } from "@/components/brand";
import { Button, buttonVariants } from "@/components/ui/button";
import type { CurrentUser } from "@/lib/dal";
import { ACCOUNT_PATH, ROLE_LABEL } from "@/lib/roles";

export function UserMenu({ user, compact = false }: { user: CurrentUser; compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
      <Avatar name={user.name} className={compact ? "hidden sm:inline-flex" : undefined} />
      <div className="min-w-0 text-right sm:text-left">
        <p className="max-w-32 truncate text-sm font-semibold sm:max-w-48">{user.name}</p>
        {!compact && <p className="text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</p>}
      </div>
      <Link
        href={ACCOUNT_PATH}
        aria-label="Ganti password"
        title="Ganti password"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "text-muted-foreground max-sm:px-2" })}
      >
        <KeyRound aria-hidden />
        <span className="hidden sm:inline">Ganti password</span>
      </Link>
      <form action={logout}>
        <Button type="submit" variant="ghost" size="sm" aria-label="Keluar" className="text-muted-foreground max-sm:px-2">
          <LogOut aria-hidden />
          <span className="hidden sm:inline">Keluar</span>
        </Button>
      </form>
    </div>
  );
}
