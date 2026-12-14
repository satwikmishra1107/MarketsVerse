import type { APIRoute } from 'astro';
import { canEditLearn, savePastedImage } from '@/lib/learn';

export const prerender = false;

// An image pasted or dropped into the chapter writing box. Answers with its address.
export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user || !canEditLearn(locals)) {
    return Response.json({ error: 'Only writers can add images.' }, { status: 403 });
  }

  const form = await request.formData();
  const saved = await savePastedImage(form.get('image'), locals.user.id);
  if (typeof saved === 'string') {
    return Response.json({ error: saved }, { status: 400 });
  }
  return Response.json(saved);
};
