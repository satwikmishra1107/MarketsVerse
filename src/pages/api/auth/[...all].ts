import type { APIRoute } from 'astro';
import { auth } from '@/lib/auth';

export const prerender = false;

// Handles every /api/auth/* route: sign-in, Google callback, session, sign-out
export const ALL: APIRoute = async (ctx) => auth.handler(ctx.request);
