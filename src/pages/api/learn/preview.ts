import type { APIRoute } from 'astro';
import { canEditLearn, renderMarkdown } from '@/lib/learn';

export const prerender = false;

// The Preview tab: turns the writing box's text into the chapter page, the same way saving does
export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user || !canEditLearn(locals)) {
    return Response.json({ error: 'Only writers can preview chapters.' }, { status: 403 });
  }

  const form = await request.formData();
  const markdown = String(form.get('markdown') ?? '');
  const rendered = await renderMarkdown(markdown);
  return Response.json({ title: rendered.heading, html: rendered.html, missingImages: rendered.missingImages });
};
