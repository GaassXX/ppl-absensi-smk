// Bagian relational query Drizzle untuk `userDisplayName` (#lib/user-name.ts), pengganti USER_NAME_SELECT.
// Dipakai di `with`, bersama `columns: { username: true }`.
export const USER_NAME_WITH = {
  admin: { columns: { name: true } },
  teacher: { columns: { name: true } },
  student: { columns: { name: true } },
  parent: { columns: { name: true } },
  counselor: { columns: { name: true } },
} as const;
