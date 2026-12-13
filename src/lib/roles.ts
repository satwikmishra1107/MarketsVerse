import type { RowDataPacket } from 'mysql2';
import { db } from './db';

// educator: hosts webinars and publishes courses (one role for both)
// writer: writes pages for the site
// mentor: posts in MarketMate
export const ROLES = ['admin', 'educator', 'writer', 'mentor'] as const;
export type Role = (typeof ROLES)[number];

// Roles people can apply for themselves. Admin and writer are only given by an admin.
export const APPLY_ROLES = ['educator', 'mentor'] as const satisfies readonly Role[];
export type ApplyRole = (typeof APPLY_ROLES)[number];

export function isApplyRole(value: unknown): value is ApplyRole {
  return APPLY_ROLES.includes(value as ApplyRole);
}

// How each role is named to members
export const ROLE_NAMES: Record<Role, string> = {
  admin: 'Admin',
  educator: 'Educator',
  writer: 'Writer',
  mentor: 'Mentor',
};

// One line on what each role does, shown on the application form
export const ROLE_DESCRIPTIONS: Record<ApplyRole, string> = {
  educator: 'Host live webinars and publish courses',
  mentor: 'Guide members and post in MarketMate',
};

export function isRole(value: unknown): value is Role {
  return ROLES.includes(value as Role);
}

// All roles a user has, e.g. ['admin', 'educator']. A member has none.
export async function getUserRoles(userId: string): Promise<Role[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT roles.name
     FROM user_roles
     JOIN roles ON roles.id = user_roles.role_id
     WHERE user_roles.user_id = ?`,
    [userId],
  );
  return rows.map((row) => row.name);
}

export async function grantRole(userId: string, role: Role, grantedBy: string) {
  // INSERT IGNORE: granting a role the user already has does nothing
  await db.query(
    `INSERT IGNORE INTO user_roles (user_id, role_id, granted_by)
     SELECT ?, roles.id, ? FROM roles WHERE roles.name = ?`,
    [userId, grantedBy, role],
  );
}

export async function removeRole(userId: string, role: Role) {
  await db.query(
    `DELETE user_roles FROM user_roles
     JOIN roles ON roles.id = user_roles.role_id
     WHERE user_roles.user_id = ? AND roles.name = ?`,
    [userId, role],
  );
}

export interface UserWithRoles {
  id: string;
  name: string;
  email: string;
  image: string | null;
  createdAt: Date;
  roles: Role[];
}

// Every user with their roles, newest first. Used by the admin page.
export async function listUsersWithRoles(): Promise<UserWithRoles[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT user.id, user.name, user.email, user.image, user.createdAt,
            GROUP_CONCAT(roles.name ORDER BY roles.id) AS roleNames
     FROM user
     LEFT JOIN user_roles ON user_roles.user_id = user.id
     LEFT JOIN roles ON roles.id = user_roles.role_id
     GROUP BY user.id
     ORDER BY user.createdAt DESC`,
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    image: row.image,
    createdAt: row.createdAt,
    roles: row.roleNames ? row.roleNames.split(',') : [],
  }));
}

interface PageContext {
  locals: App.Locals;
  url: URL;
  redirect: (path: string) => Response;
}

// Put at the top of a protected page:
//   const blocked = requireRole(Astro, 'admin');
//   if (blocked) return blocked;
// Not signed in → sign-in page. Signed in without the role → homepage.
export function requireRole(page: PageContext, role: Role): Response | null {
  if (!page.locals.user) {
    return page.redirect(`/signin?next=${encodeURIComponent(page.url.pathname)}`);
  }
  if (!page.locals.roles.includes(role)) {
    return page.redirect('/');
  }
  return null;
}
