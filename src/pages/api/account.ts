import type { APIRoute } from 'astro';
import { hasAnyRequest } from '@/lib/requests';

export const prerender = false;

// Extra details for the account menu, which runs on pre-built pages and can't ask the database itself
export const GET: APIRoute = async ({ locals }) => {
  let hasApplications = false;
  if (locals.user) {
    hasApplications = await hasAnyRequest(locals.user.id);
  }
  return Response.json({ hasApplications }, { headers: { 'Cache-Control': 'private, no-store' } });
};
