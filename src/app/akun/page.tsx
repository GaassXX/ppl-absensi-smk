import type { Metadata } from "next";
import { ActionForm } from "@/components/form/action-form";
import { TextField } from "@/components/form/fields";
import { requireUser } from "@/lib/dal";
import { ROLE_LABEL } from "@/lib/roles";
import { changePassword } from "./actions";

export const metadata: Metadata = {
  title: "Ganti Password | Absensi SMK Putra Perdana",
};

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">Ganti Password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Masuk sebagai <strong className="text-foreground">{user.name}</strong> ({ROLE_LABEL[user.role]}, username{" "}
          <span className="font-mono">{user.username}</span>).
        </p>
      </div>

      {user.mustChangePassword && (
        <p role="status" className="surface max-w-xl border-warning/40 bg-warning/5 p-3 text-sm" data-testid="must-change-password">
          Akun Anda masih memakai <strong>password awal</strong> dari sekolah (untuk siswa: NIS Anda). Ganti dulu dengan password Anda
          sendiri sebelum memakai aplikasi.
        </p>
      )}

      <ActionForm action={changePassword} submitLabel="Ganti password">
        {/* Membantu password manager menyimpan password baru untuk akun yang benar. */}
        <input type="text" name="username" autoComplete="username" defaultValue={user.username} hidden readOnly />
        <TextField
          name="currentPassword"
          label="Password lama"
          type="password"
          autoComplete="current-password"
          hint={user.mustChangePassword ? "Password yang tadi dipakai untuk login." : undefined}
          required
        />
        <TextField
          name="newPassword"
          label="Password baru"
          type="password"
          autoComplete="new-password"
          hint="Minimal 8 karakter, tidak sama dengan username atau NIS."
          required
        />
        <TextField name="confirmPassword" label="Ulangi password baru" type="password" autoComplete="new-password" required />
      </ActionForm>

      <p className="max-w-xl text-sm text-muted-foreground">
        Perangkat lain yang sedang login dengan akun ini tetap masuk sampai sesinya berakhir (paling lama 8 jam). Jika password Anda
        diketahui orang lain, ganti password lalu hubungi Admin TU.
      </p>
    </div>
  );
}
