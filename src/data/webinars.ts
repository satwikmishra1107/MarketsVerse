// Sample webinars. These move to the database once the backend is in place.
import type { ImageMetadata } from 'astro';
// Sample host photos (free-licence stock photos). The cutouts are framed from the background-removed PNGs in src/assets/hosts/faces.
import photoElena from '@/assets/hosts/avatar/host5.jpg';
import cutoutElena from '@/assets/hosts/banner/host5.png';
import photoLukas from '@/assets/hosts/avatar/host1.jpg';
import cutoutLukas from '@/assets/hosts/banner/host1.png';
import photoDaniel from '@/assets/hosts/avatar/host2.jpg';
import cutoutDaniel from '@/assets/hosts/banner/host2.png';
import photoMarco from '@/assets/hosts/avatar/host3.jpg';
import cutoutMarco from '@/assets/hosts/banner/host3.png';
import photoRahul from '@/assets/hosts/avatar/host4.jpg';
import cutoutRahul from '@/assets/hosts/banner/host4.png';
import photoNabil from '@/assets/hosts/avatar/host6.jpg';
import cutoutNabil from '@/assets/hosts/banner/host6.png';
import photoTariq from '@/assets/hosts/avatar/host7.jpg';
import cutoutTariq from '@/assets/hosts/banner/host7.png';

export interface Host {
  name: string;
  role: string;
  /** Without a photo the host shows as their initials */
  photo?: ImageMetadata;
  /** Same photo with the background removed (done by hand at approval); used in the webinar banner */
  cutout?: ImageMetadata;
  /** A few lines the host writes about themselves */
  bio?: string;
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
  /** Longer write-up by the host, one string per paragraph. Falls back to the summary. */
  about?: string[];
  /** People who saved a seat */
  enrolled: number;
  /** Shown to registered people only, once that exists */
  meetUrl?: string;
}

const elena: Host = {
  name: 'Elena Novak',
  role: 'Equity research analyst',
  photo: photoElena,
  cutout: cutoutElena,
  bio: 'Elena has spent eight years reading company filings for a living, first at a brokerage and now at an independent research firm. She runs these sessions because she wishes someone had shown her this in college.',
};
const lukas: Host = { name: 'Lukas Weber', role: 'Macro economist', photo: photoLukas, cutout: cutoutLukas };
const daniel: Host = { name: 'Daniel Costa', role: 'Investment banker', photo: photoDaniel, cutout: cutoutDaniel };
const marco: Host = { name: 'Marco Silva', role: 'Derivatives trader', photo: photoMarco, cutout: cutoutMarco };
const rahul: Host = { name: 'Rahul Verma', role: 'Product lead, fintech', photo: photoRahul, cutout: cutoutRahul };
const nabil: Host = { name: 'Nabil Hossain', role: 'Blockchain engineer', photo: photoNabil, cutout: cutoutNabil };
const tariq: Host = { name: 'Tariq Siddiqui', role: 'Valuation analyst', photo: photoTariq, cutout: cutoutTariq };

export const webinars: Webinar[] = [
  {
    slug: 'reading-a-balance-sheet',
    title: 'Reading a balance sheet without a finance degree',
    summary: 'We open a real annual report together and learn what to look at first, what to skip, and the few numbers that tell you most of the story.',
    startsAt: '2026-12-18T19:00:00+05:30',
    durationMins: 60,
    topic: 'Stock market',
    host: elena,
    enrolled: 186,
    about: [
      'Most people never open an annual report because it looks like 300 pages of noise. It is not. A handful of pages tell you whether a business is healthy, and once you know where to look, it takes minutes.',
      'In this session we pick one well-known Indian company and go through its latest balance sheet together, on screen, line by line. You do not need any finance background, just curiosity and maybe a notebook.',
      'We will keep the last 15 minutes for your questions, so bring a company you are curious about.',
    ],
    learn: [
      'The three statements and how they connect',
      'Spotting debt that should worry you',
      'A five-minute checklist you can reuse on any company',
    ],
  },
  {
    slug: 'what-investment-bankers-actually-do',
    title: 'What investment bankers actually do all day',
    summary: 'Deals, pitch books and late nights: a banker walks through a real (anonymised) deal from first call to closing.',
    startsAt: '2026-12-20T18:00:00+05:30',
    durationMins: 75,
    topic: 'Investment banking',
    host: daniel,
    enrolled: 412,
    learn: ['How an IPO or merger comes together', 'The roles inside a deal team', 'How freshers get their first IB job in India'],
  },
  {
    slug: 'price-action-basics',
    title: 'Price action basics: reading a chart honestly',
    summary: 'Candles, support and resistance, and why most chart patterns you see online fail. No signals, no tips, just how to read what is there.',
    startsAt: '2026-12-22T20:00:00+05:30',
    durationMins: 60,
    topic: 'Trading',
    host: marco,
    enrolled: 298,
    learn: ['Reading candlesticks', 'Support, resistance and volume', 'Why risk management matters more than entries'],
  },
  {
    slug: 'budget-2027-what-it-means',
    title: 'Budget 2027: what it means for your money',
    summary: 'A calm walk through the Union Budget the week before it lands: what to watch for, and how changes usually reach markets and salaries.',
    startsAt: '2027-01-08T19:30:00+05:30',
    durationMins: 75,
    topic: 'Economy',
    host: lukas,
    enrolled: 154,
    learn: [
      'How the budget is put together and who it affects',
      'Tax changes that matter for salaried people',
      'Why markets react the way they do on budget day',
    ],
  },
  {
    slug: 'valuation-101-dcf',
    title: 'Valuation 101: building a simple DCF',
    summary: 'The model every analyst builds in their first week, built live in a spreadsheet you can copy.',
    startsAt: '2027-01-12T19:00:00+05:30',
    durationMins: 90,
    topic: 'Investment banking',
    host: tariq,
    enrolled: 137,
    learn: ['Forecasting cash flows', 'Choosing a discount rate', 'Sanity-checking the answer'],
  },
  {
    slug: 'options-without-the-jargon',
    title: 'Options without the jargon',
    summary: 'Calls, puts and why most retail options traders in India lose money, explained with simple examples.',
    startsAt: '2027-01-15T20:00:00+05:30',
    durationMins: 60,
    topic: 'Trading',
    host: marco,
    enrolled: 221,
    learn: ['What an option really is', 'How premiums are priced', 'What SEBI data says about F&O losses'],
  },
  {
    slug: 'crypto-beyond-the-hype',
    title: 'Crypto beyond the hype',
    summary: 'What a blockchain actually is, where crypto stands legally in India, and the questions to ask before you put money into any coin.',
    startsAt: '2027-01-22T19:00:00+05:30',
    durationMins: 60,
    topic: 'Crypto',
    host: nabil,
    enrolled: 263,
    learn: ['Blockchains explained without jargon', 'Tax and rules for crypto in India today', 'Red flags that most scams share'],
  },
  {
    slug: 'how-wallets-and-keys-work',
    title: 'How wallets and keys keep your crypto safe',
    summary: 'Hot wallets, cold wallets, seed phrases and the mistakes that cost people everything.',
    startsAt: '2027-01-29T19:00:00+05:30',
    durationMins: 45,
    topic: 'Crypto',
    host: nabil,
    enrolled: 98,
    learn: ['Public and private keys', 'Choosing a wallet', 'Keeping a seed phrase safe'],
  },
  {
    slug: 'careers-in-finance-and-ai',
    title: 'Careers where finance meets AI',
    summary: 'Three people working in fintech share how they got there, what a normal week looks like, and the skills that actually got them hired.',
    startsAt: '2027-02-05T18:30:00+05:30',
    durationMins: 90,
    topic: 'Careers',
    host: rahul,
    enrolled: 176,
    learn: ['Roles that exist today and the ones growing fast', 'Skills to build in college or your first job', 'Live Q&A with the panel'],
  },
];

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
