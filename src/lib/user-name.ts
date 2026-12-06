// Nama tampilan pengguna dari profil perannya (admin, guru, siswa, orang tua, Guru BK).

// Bagian query untuk fungsi ini ada di #lib/server/user-name.ts (USER_NAME_WITH).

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
