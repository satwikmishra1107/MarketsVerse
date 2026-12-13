import type { APIRoute } from 'astro';
import { getUpload } from '@/lib/uploads';

export const prerender = false;

// Shows an uploaded photo or ID. Only admins and the person who uploaded it can see it.
export const GET: APIRoute = async ({ params, locals }) => {
  if (!locals.user) {
    return new Response('Sign in to see this file.', { status: 401 });
  }

  const id = Number(params.id);
  let upload = null;
  if (Number.isInteger(id) && id > 0) {
    upload = await getUpload(id);
  }

  const isOwner = upload?.userId === locals.user.id;
  const isAdmin = locals.roles.includes('admin');
  // Same answer for "missing" and "not yours", so people can't guess which IDs exist
  if (!upload || (!isOwner && !isAdmin)) {
    return new Response('File not found.', { status: 404 });
  }

  // PDFs download instead of opening, so nothing inside them runs on our site.
  // Images open in the browser, locked down so they can't run anything either.
  const headers: Record<string, string> = {
    'Content-Type': upload.mime,
    // Private files: never stored by shared caches
    'Cache-Control': 'private, no-store',
  };
  if (upload.mime === 'application/pdf') {
    headers['Content-Disposition'] = `attachment; filename="government-id-${id}.pdf"`;
  } else {
    headers['Content-Disposition'] = 'inline';
    headers['Content-Security-Policy'] = "sandbox; default-src 'none'; img-src 'self'";
  }

  return new Response(new Uint8Array(upload.data), { headers });
};
