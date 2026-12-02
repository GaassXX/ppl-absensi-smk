// Nama tampilan pengguna dari profil perannya (admin, guru, siswa, orang tua, Guru BK).

/** Bagian `select` Prisma untuk `userDisplayName`. */
export const USER_NAME_SELECT = {
  username: true,
  admin: { select: { name: true } },
  teacher: { select: { name: true } },
  student: { select: { name: true } },
  parent: { select: { name: true } },
  counselor: { select: { name: true } },
} as const;

type NamedProfile = { name: string } | null;

export type UserWithProfiles = {
  username: string;
  admin?: NamedProfile;
  teacher?: NamedProfile;
  student?: NamedProfile;
  parent?: NamedProfile;
  counselor?: NamedProfile;
};

/** Nama dari profil, atau username jika profil tidak ada. */
export function userDisplayName(user: UserWithProfiles) {
  return (
    user.admin?.name ?? user.teacher?.name ?? user.student?.name ?? user.parent?.name ?? user.counselor?.name ?? user.username
  );
}
