import type { APIRoute } from 'astro';
import { getChapterImage } from '@/lib/learn';

export const prerender = false;

// A chapter image, e.g. /learn/images/3f9a0c1d2b4e5f60.webp. Public, like the chapters themselves.
export const GET: APIRoute = async ({ params }) => {
  const match = /^([0-9a-f]{16})\.webp$/.exec(params.file ?? '');
  if (!match) {
    return new Response('Image not found.', { status: 404 });
  }

  const data = await getChapterImage(match[1]);
  if (!data) {
    return new Response('Image not found.', { status: 404 });
  }

  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': 'image/webp',
      // A replaced image gets a new address, so browsers can keep this one for a year
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
