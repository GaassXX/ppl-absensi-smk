import "server-only";
import argon2 from "argon2";

export function hashPassword(password: string) {
  return argon2.hash(password);
}

/** Mencocokkan password dengan hash argon2 yang tersimpan. Hash yang rusak dianggap tidak cocok. */
export async function verifyPassword(hash: string, password: string) {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}
