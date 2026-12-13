import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from './db';
import { ROLES, type Role } from './roles';

// Form answers saved as JSON. Each role's form decides the shape.
export type Answers = Record<string, unknown>;

// Saves a new application. Returns false if one is already pending
// (the database's unique key blocks a second one, even if two forms are sent at once).
export async function createRequest(userId: string, role: Role, answers: Answers): Promise<boolean> {
  try {
    await db.query(
      `INSERT INTO role_requests (user_id, role_id, answers)
       SELECT ?, roles.id, ? FROM roles WHERE roles.name = ?`,
      [userId, JSON.stringify(answers), role],
    );
    return true;
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      return false;
    }
    throw error;
  }
}

// How many applications are waiting for each role, e.g. { admin: 0, educator: 3, writer: 1, mentor: 0 }
export async function countPendingByRole(): Promise<Record<Role, number>> {
  const counts = { admin: 0, educator: 0, writer: 0, mentor: 0 } satisfies Record<Role, number>;
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT roles.name, COUNT(*) AS total
     FROM role_requests
     JOIN roles ON roles.id = role_requests.role_id
     WHERE role_requests.status = 'pending'
     GROUP BY roles.name`,
  );
  for (const row of rows) {
    if (ROLES.includes(row.name)) {
      counts[row.name as Role] = Number(row.total);
    }
  }
  return counts;
}

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export function isRequestStatus(value: unknown): value is RequestStatus {
  return value === 'pending' || value === 'approved' || value === 'rejected';
}

export interface RoleRequest {
  id: number;
  role: Role;
  answers: Answers;
  status: RequestStatus;
  createdAt: Date;
  reviewComment: string | null;
  reviewedAt: Date | null;
  reviewerName: string | null;
  applicant: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    joinedAt: Date;
  };
}

// The same columns for the list and the detail page
const requestColumns = `
  role_requests.id, roles.name AS role, role_requests.answers, role_requests.status,
  role_requests.created_at, role_requests.review_comment, role_requests.reviewed_at,
  reviewer.name AS reviewer_name,
  applicant.id AS applicant_id, applicant.name AS applicant_name, applicant.email AS applicant_email,
  applicant.image AS applicant_image, applicant.createdAt AS applicant_joined
  FROM role_requests
  JOIN roles ON roles.id = role_requests.role_id
  JOIN user AS applicant ON applicant.id = role_requests.user_id
  LEFT JOIN user AS reviewer ON reviewer.id = role_requests.reviewed_by`;

function toRoleRequest(row: RowDataPacket): RoleRequest {
  // MariaDB stores JSON as text, so it can come back as a string
  let answers = row.answers;
  if (typeof answers === 'string') {
    answers = JSON.parse(answers);
  }
  return {
    id: row.id,
    role: row.role,
    answers,
    status: row.status,
    createdAt: row.created_at,
    reviewComment: row.review_comment,
    reviewedAt: row.reviewed_at,
    reviewerName: row.reviewer_name,
    applicant: {
      id: row.applicant_id,
      name: row.applicant_name,
      email: row.applicant_email,
      image: row.applicant_image,
      joinedAt: row.applicant_joined,
    },
  };
}

// Applications with one status, for one role or (with null) every role.
// Pending ones oldest first, so the longest-waiting is on top.
export async function listRequests(role: Role | null, status: RequestStatus): Promise<RoleRequest[]> {
  const order = status === 'pending' ? 'role_requests.created_at ASC' : 'role_requests.reviewed_at DESC';
  let roleFilter = '';
  const params: string[] = [status];
  if (role) {
    roleFilter = 'AND roles.name = ?';
    params.push(role);
  }
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT ${requestColumns}
     WHERE role_requests.status = ? ${roleFilter}
     ORDER BY ${order}`,
    params,
  );
  return rows.map(toRoleRequest);
}

// True if this person has ever applied for any role. Decides if "My applications" shows in the account menu.
export async function hasAnyRequest(userId: string): Promise<boolean> {
  const [rows] = await db.query<RowDataPacket[]>('SELECT id FROM role_requests WHERE user_id = ? LIMIT 1', [userId]);
  return rows.length > 0;
}

// Everything one person has applied for, newest first. Used on their applications page.
export async function listRequestsForUser(userId: string): Promise<RoleRequest[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT ${requestColumns}
     WHERE role_requests.user_id = ?
     ORDER BY role_requests.created_at DESC`,
    [userId],
  );
  return rows.map(toRoleRequest);
}

export async function getRequest(id: number): Promise<RoleRequest | null> {
  const [rows] = await db.query<RowDataPacket[]>(`SELECT ${requestColumns} WHERE role_requests.id = ?`, [id]);
  if (rows.length === 0) {
    return null;
  }
  return toRoleRequest(rows[0]);
}

// Approve or reject an application. Approving also gives the person the role.
// Returns false if someone else already reviewed it.
export async function reviewRequest(id: number, decision: 'approved' | 'rejected', comment: string, reviewerId: string): Promise<boolean> {
  const connection = await db.getConnection();
  try {
    // Both changes happen together or not at all
    await connection.beginTransaction();

    const [result] = await connection.query<ResultSetHeader>(
      `UPDATE role_requests
       SET status = ?, is_pending = NULL, review_comment = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
       WHERE id = ? AND status = 'pending'`,
      [decision, comment || null, reviewerId, id],
    );
    if (result.affectedRows === 0) {
      await connection.rollback();
      return false;
    }

    if (decision === 'approved') {
      await connection.query(
        `INSERT IGNORE INTO user_roles (user_id, role_id, granted_by)
         SELECT user_id, role_id, ? FROM role_requests WHERE id = ?`,
        [reviewerId, id],
      );
    }

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
