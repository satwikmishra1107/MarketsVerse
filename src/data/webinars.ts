// Webinars until they come from the database. Empty for now: educators will create them.
import type { ImageMetadata } from 'astro';

export interface Host {
  name: string;
  role: string;
  /** Without a photo the host shows as their initials */
  photo?: ImageMetadata;
  /** Background-removed photo for the webinar banner */
  cutout?: ImageMetadata;
  bio?: string;
}

export interface Webinar {
  slug: string;
  title: string;
  summary: string;
  /** e.g. 2026-12-18T19:00:00+05:30 */
  startsAt: string;
  durationMins: number;
  topic: string;
  host: Host;
  learn: string[];
  /** One string per paragraph; falls back to the summary */
  about?: string[];
  enrolled: number;
  /** Only shown to people who registered */
  meetUrl?: string;
}

export const webinars: Webinar[] = [];

const endsAt = (w: Webinar) => new Date(w.startsAt).getTime() + w.durationMins * 60_000;

export const isPast = (w: Webinar, now = Date.now()) => endsAt(w) <= now;

/** Webinars that haven't finished yet, soonest first. */
export const upcomingWebinars = (now = Date.now()) =>
  webinars.filter((w) => !isPast(w, now)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));

const ist = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...opts });

export function formatWhen(w: Webinar) {
  const d = new Date(w.startsAt);
  return {
    day: ist({ day: 'numeric' }).format(d),
    month: ist({ month: 'short' }).format(d),
    weekday: ist({ weekday: 'long' }).format(d),
    date: ist({ weekday: 'short', day: 'numeric', month: 'short' }).format(d),
    time: `${ist({ hour: 'numeric', minute: '2-digit', hour12: true }).format(d).toUpperCase()} IST`,
  };
}

const compact = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');

/** Google Calendar "add event" link. */
export function calendarUrl(w: Webinar, pageUrl: string) {
  const start = new Date(w.startsAt).getTime();
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${w.title} · MarketsVerse`,
    dates: `${compact(start)}/${compact(endsAt(w))}`,
    details: `${w.summary}\n\nDetails and joining link: ${pageUrl}`,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export const seatUrl = (w: Webinar) => `/signin?next=${encodeURIComponent(`/webinars/${w.slug}`)}`;
