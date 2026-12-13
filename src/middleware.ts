import { defineMiddleware } from 'astro:middleware';
import { auth } from '@/lib/auth';

// Put the signed-in user on Astro.locals for pages that render on each visit
export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered || context.url.pathname.startsWith('/api/auth/')) return next();

  const session = await auth.api.getSession({ headers: context.request.headers });
  context.locals.user = session?.user ?? null;
  context.locals.session = session?.session ?? null;
  return next();
});
