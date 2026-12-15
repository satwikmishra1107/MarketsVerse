import type { APIRoute } from 'astro';
import { listPublicLearnPages } from '@/lib/learn';
import { listUpcoming } from '@/lib/webinars';
import { courses } from '@/data/courses';

export const prerender = false;

// The list of public pages we hand to Google (submitted once in Search Console).
// Built on each request, so newly published Learn chapters show up by themselves.

// Pages that are always there. Sign-in, admin, account and coming-soon pages are left out.
const MAIN_PAGES = ['/', '/about', '/community', '/learn', '/courses', '/webinars', '/newsletter', '/apply'];

interface Entry {
  path: string;
  updatedAt?: Date;
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://marketsverse.in');

  const entries: Entry[] = MAIN_PAGES.map((path) => ({ path }));
  for (const webinar of await listUpcoming()) {
    entries.push({ path: `/webinars/${webinar.slug}` });
  }
  for (const course of courses) {
    entries.push({ path: `/courses/${course.slug}` });
  }
  entries.push(...(await listPublicLearnPages()));

  const urls = entries.map((entry) => {
    const loc = escapeXml(new URL(entry.path, base).href);
    let lastmod = '';
    if (entry.updatedAt) {
      lastmod = `<lastmod>${entry.updatedAt.toISOString()}</lastmod>`;
    }
    return `  <url><loc>${loc}</loc>${lastmod}</url>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      // Google fetches it now and then; an hour old is fine
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
