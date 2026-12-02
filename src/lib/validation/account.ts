// Ganti password sendiri (PU-12). Dipakai di Server Action, jadi tetap berlaku
// walaupun validasi di browser dilewati.
import { z } from "zod";
import { password } from "./master-data";

/** Skema form ganti password. `username` dipakai agar password baru tidak sama dengan username/NIS. */
export function changePasswordSchema(username: string) {
  return z
    .object({
      currentPassword: z
        .string({ error: "Password lama wajib diisi." })
        .min(1, "Password lama wajib diisi.")
        .max(200, "Password terlalu panjang."),
      newPassword: password,
      confirmPassword: z.string({ error: "Ulangi password baru." }).min(1, "Ulangi password baru."),
    })
    .refine((v) => v.newPassword !== v.currentPassword, {
      path: ["newPassword"],
      message: "Password baru harus berbeda dari password lama.",
    })
    .refine((v) => v.newPassword.trim().toLowerCase() !== username.toLowerCase(), {
      path: ["newPassword"],
      message: "Password tidak boleh sama dengan username atau NIS.",
    })
    .refine((v) => v.confirmPassword === v.newPassword, {
      path: ["confirmPassword"],
      message: "Ulangi password baru dengan isian yang sama.",
    });
}
