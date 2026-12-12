// Sample webinars. These move to the database once the backend is in place.
import type { ImageMetadata } from 'astro';
// Placeholder host photos (the founder placeholders); swap for real host photos.
import photoAnanya from '@/assets/photos/founder-2.jpg';
import photoVikram from '@/assets/photos/founder-1.jpg';
import photoRohan from '@/assets/photos/founder-3.jpg';

export interface Host {
  name: string;
  role: string;
  /** Without a photo the host shows as their initials */
  photo?: ImageMetadata;
}

export interface Webinar {
  slug: string;
  title: string;
  summary: string;
  /** Start time with its IST offset, e.g. 2026-12-18T19:00:00+05:30 */
  startsAt: string;
  durationMins: number;
  topic: string;
  host: Host;
  learn: string[];
  /** Shown to registered people only, once that exists */
  meetUrl?: string;
  recordingUrl?: string;
}

export const webinars: Webinar[] = [
  {
    slug: 'reading-a-balance-sheet',
    title: 'Reading a balance sheet without a finance degree',
    summary: 'We open a real annual report together and learn what to look at first, what to skip, and the few numbers that tell you most of the story.',
    startsAt: '2026-12-18T19:00:00+05:30',
    durationMins: 60,
    topic: 'Stock market',
    host: { name: 'Ananya Rao', role: 'Equity research analyst', photo: photoAnanya },
    learn: [
      'The three statements and how they connect',
      'Spotting debt that should worry you',
      'A five-minute checklist you can reuse on any company',
    ],
  },
  {
    slug: 'budget-2027-what-it-means',
    title: 'Budget 2027: what it means for your money',
    summary: 'A calm walk through the Union Budget the week before it lands: what to watch for, and how changes usually reach markets and salaries.',
    startsAt: '2027-01-08T19:30:00+05:30',
    durationMins: 75,
    topic: 'Economy',
    host: { name: 'Vikram Sethi', role: 'Macro economist', photo: photoVikram },
    learn: [
      'How the budget is put together and who it affects',
      'Tax changes that matter for salaried people',
      'Why markets react the way they do on budget day',
    ],
  },
  {
    slug: 'crypto-beyond-the-hype',
    title: 'Crypto beyond the hype',
    summary: 'What a blockchain actually is, where crypto stands legally in India, and the questions to ask before you put money into any coin.',
    startsAt: '2027-01-22T19:00:00+05:30',
    durationMins: 60,
    topic: 'Crypto',
    host: { name: 'Meera Iyer', role: 'Blockchain engineer' },
    learn: [
      'Blockchains explained without jargon',
      'Tax and rules for crypto in India today',
      'Red flags that most scams share',
    ],
  },
  {
    slug: 'careers-in-finance-and-ai',
    title: 'Careers where finance meets AI',
    summary: 'Three people working in fintech share how they got there, what a normal week looks like, and the skills that actually got them hired.',
    startsAt: '2027-02-05T18:30:00+05:30',
    durationMins: 90,
    topic: 'Careers',
    host: { name: 'Rohan Kapoor', role: 'Product lead, fintech', photo: photoRohan },
    learn: [
      'Roles that exist today and the ones growing fast',
      'Skills to build in college or your first job',
      'Live Q&A with the panel',
    ],
  },
  {
    slug: 'sip-vs-lump-sum',
    title: 'SIP or lump sum? Investing your first ₹10,000',
    summary: 'Two simple ways to start investing, what the past numbers really show, and how to pick the one that suits you.',
    startsAt: '2026-11-27T19:00:00+05:30',
    durationMins: 60,
    topic: 'Investing',
    host: { name: 'Ananya Rao', role: 'Equity research analyst', photo: photoAnanya },
    learn: ['How SIPs and lump sums differ', 'What returns to realistically expect', 'Picking your first mutual fund'],
    recordingUrl: 'https://youtube.com/',
  },
  {
    slug: 'how-interest-rates-move-markets',
    title: 'How interest rates move markets',
    summary: 'Why one RBI announcement can move stocks, bonds and your home loan EMI on the same day.',
    startsAt: '2026-11-13T19:30:00+05:30',
    durationMins: 60,
    topic: 'Economy',
    host: { name: 'Vikram Sethi', role: 'Macro economist', photo: photoVikram },
    learn: ['What the repo rate is', 'How rate changes ripple through markets', 'What it means for loans and savings'],
    recordingUrl: 'https://youtube.com/',
  },
  {
    slug: 'your-first-demat-account',
    title: 'Your first demat account, step by step',
    summary: 'Opening an account, placing your first order, and the charges nobody mentions up front.',
    startsAt: '2026-10-30T19:00:00+05:30',
    durationMins: 45,
    topic: 'Stock market',
    host: { name: 'Ananya Rao', role: 'Equity research analyst', photo: photoAnanya },
    learn: ['Choosing a broker', 'Placing and tracking an order', 'Hidden charges to check'],
    recordingUrl: 'https://youtube.com/',
  },
];

const endsAt = (w: Webinar) => new Date(w.startsAt).getTime() + w.durationMins * 60_000;

/** Upcoming first (soonest on top), then past (most recent on top). */
export function splitWebinars(now = Date.now()) {
  const upcoming = webinars.filter((w) => endsAt(w) > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = webinars.filter((w) => endsAt(w) <= now).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  return { upcoming, past };
}

export const isPast = (w: Webinar, now = Date.now()) => endsAt(w) <= now;

const ist = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...opts });

export function formatWhen(w: Webinar) {
  const d = new Date(w.startsAt);
  return {
    day: ist({ day: 'numeric' }).format(d),
    month: ist({ month: 'short' }).format(d),
    weekday: ist({ weekday: 'long' }).format(d),
    date: ist({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(d),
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

