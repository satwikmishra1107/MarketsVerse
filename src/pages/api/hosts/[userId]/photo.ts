import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2';
import { db } from '@/lib/db';
import { uploadIdsOf } from '@/lib/application-form';
import { getUpload } from '@/lib/uploads';

export const prerender = false;

// An educator's public profile photo: the one from their approved educator application.
// The admin checks the photo while reviewing the application, so approving it makes it public.
// Other uploads (pending applications, government IDs) stay private in /api/uploads.
export const GET: APIRoute = async ({ params }) => {
  const notFound = new Response('Photo not found.', { status: 404 });

  // They must still be an educator, and the application must be approved
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT role_requests.answers
     FROM role_requests
     JOIN roles ON roles.id = role_requests.role_id
     JOIN user_roles ON user_roles.user_id = role_requests.user_id AND user_roles.role_id = roles.id
     WHERE role_requests.user_id = ? AND roles.name = 'educator' AND role_requests.status = 'approved'
     ORDER BY role_requests.reviewed_at DESC
     LIMIT 1`,
    [params.userId],
  );
  if (rows.length === 0) {
    return notFound;
  }

  let answers = rows[0].answers;
  if (typeof answers === 'string') {
    answers = JSON.parse(answers);
  }
  const photoId = uploadIdsOf(answers).photo;
  if (!photoId) {
    return notFound;
  }

  const upload = await getUpload(photoId);
  if (!upload || upload.kind !== 'photo' || upload.userId !== params.userId) {
    return notFound;
  }

  return new Response(new Uint8Array(upload.data), {
    headers: {
      'Content-Type': upload.mime,
      'Cache-Control': 'public, max-age=3600',
      'Content-Security-Policy': "sandbox; default-src 'none'",
    },
  });
};
