// Courses until they come from the database. The sample ones only show in `pnpm dev`, so the live site stays empty.
import type { Host } from '@/lib/webinars';
import type { MotifKind } from '@/lib/motifs';

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CourseFormat = 'Recorded' | 'Live' | 'Live + Recorded';

export interface Lesson {
  title: string;
  mins: number;
  /** Free to watch before buying */
  preview?: boolean;
}

export interface CourseModule {
  title: string;
  lessons: Lesson[];
}

export interface CourseCover {
  /** Background and text colour of the drawn cover */
  bg: string;
  fg: string;
  motif?: MotifKind;
}

export interface Course {
  slug: string;
  title: string;
  summary: string;
  topic: string;
  level: CourseLevel;
  language: string;
  format: CourseFormat;
  /** In rupees, taxes included. 0 means free. */
  price: number;
  /** Price before a discount, shown struck through */
  fullPrice?: number;
  host: Host;
  cover: CourseCover;
  /** e.g. 2026-12-01; used for "Newest" sorting */
  publishedAt: string;
  learn: string[];
  /** One string per paragraph; falls back to the summary */
  about?: string[];
  /** Who the course is for */
  forWho?: string[];
  curriculum: CourseModule[];
}

export const LEVELS: CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

// PLACEHOLDER hosts and courses for building the pages. Replace or remove once real courses exist.
const sampleHostA: Host = { name: 'Ananya Rao', role: 'Equity research analyst', bio: 'Placeholder bio. Ananya has spent eight years reading annual reports so you don’t have to start from zero.' };
const sampleHostB: Host = { name: 'Vikram Shah', role: 'Derivatives trader', bio: 'Placeholder bio. Vikram trades index options and teaches the risk side first.' };
const sampleHostC: Host = { name: 'Meera Iyer', role: 'Macro economist', bio: 'Placeholder bio. Meera writes about the RBI, inflation and what they mean for your money.' };

const sampleCourses: Course[] = [
  {
    slug: 'stock-market-from-zero',
    title: 'The Stock Market from Zero',
    summary: 'What a share is, how the market works, and how to open your first account without getting lost.',
    topic: 'Stocks',
    level: 'Beginner',
    language: 'English',
    format: 'Recorded',
    price: 0,
    host: sampleHostA,
    cover: { bg: '#cfe8d5', fg: '#173b2e', motif: 'bars' },
    publishedAt: '2026-12-01',
    learn: ['What a share actually is', 'How NSE and BSE work', 'Opening a demat account step by step', 'Reading a stock quote'],
    forWho: ['You have never bought a share', 'You want the basics before anything else'],
    curriculum: [
      {
        title: 'Getting started',
        lessons: [
          { title: 'Why markets exist', mins: 8, preview: true },
          { title: 'Shares, owners and dividends', mins: 12 },
        ],
      },
      {
        title: 'Your first account',
        lessons: [
          { title: 'Demat and trading accounts', mins: 10 },
          { title: 'Placing a first order', mins: 14 },
        ],
      },
    ],
  },
  {
    slug: 'reading-annual-reports',
    title: 'Reading Annual Reports Like an Analyst',
    summary: 'Balance sheets, cash flows and the notes that matter, using real Indian companies as examples.',
    topic: 'Fundamental Analysis',
    level: 'Intermediate',
    language: 'English',
    format: 'Recorded',
    price: 2499,
    fullPrice: 3999,
    host: sampleHostA,
    cover: { bg: '#efe5cf', fg: '#173b2e', motif: 'pie' },
    publishedAt: '2026-11-20',
    learn: ['Reading the three financial statements', 'Spotting red flags in the notes', 'Ratios that actually matter', 'Building a simple company checklist'],
    curriculum: [
      {
        title: 'The three statements',
        lessons: [
          { title: 'Profit and loss', mins: 18, preview: true },
          { title: 'Balance sheet', mins: 22 },
          { title: 'Cash flow', mins: 20 },
        ],
      },
      {
        title: 'Going deeper',
        lessons: [
          { title: 'Notes to accounts', mins: 25 },
          { title: 'Related-party deals', mins: 15 },
          { title: 'Your checklist', mins: 12 },
        ],
      },
    ],
  },
  {
    slug: 'price-action-basics',
    title: 'Price Action and Candlestick Basics',
    summary: 'Read what a chart is telling you: candles, support, resistance and trends, without a pile of indicators.',
    topic: 'Technical Analysis',
    level: 'Beginner',
    language: 'English',
    format: 'Live + Recorded',
    price: 1499,
    host: sampleHostB,
    cover: { bg: '#10241d', fg: '#e9efe3', motif: 'candles' },
    publishedAt: '2026-12-08',
    learn: ['Reading single candles and patterns', 'Drawing support and resistance', 'Spotting a trend early', 'Why most patterns fail'],
    curriculum: [
      {
        title: 'Candles',
        lessons: [
          { title: 'Anatomy of a candle', mins: 9, preview: true },
          { title: 'Common patterns', mins: 16 },
        ],
      },
      {
        title: 'Structure',
        lessons: [
          { title: 'Support and resistance', mins: 18 },
          { title: 'Trends and ranges', mins: 15 },
        ],
      },
    ],
  },
  {
    slug: 'options-risk-first',
    title: 'Options, Risk First',
    summary: 'Calls, puts and the Greeks, taught from the side most courses skip: how much you can lose.',
    topic: 'Derivatives',
    level: 'Advanced',
    language: 'English',
    format: 'Live',
    price: 4999,
    host: sampleHostB,
    cover: { bg: '#dde6d3', fg: '#173b2e', motif: 'line' },
    publishedAt: '2026-10-30',
    learn: ['How option prices move', 'Delta, theta and vega in plain words', 'Position sizing', 'Why most F&O traders lose money'],
    curriculum: [
      {
        title: 'Foundations',
        lessons: [
          { title: 'Calls and puts', mins: 20, preview: true },
          { title: 'Premium and expiry', mins: 18 },
        ],
      },
      {
        title: 'Managing risk',
        lessons: [
          { title: 'The Greeks', mins: 30 },
          { title: 'Sizing a position', mins: 22 },
          { title: 'Live Q&A recap', mins: 45 },
        ],
      },
    ],
  },
  {
    slug: 'rbi-and-your-money',
    title: 'The RBI and Your Money',
    summary: 'Repo rates, inflation and the budget, explained so the news finally makes sense.',
    topic: 'Macro',
    level: 'Beginner',
    language: 'Hindi',
    format: 'Recorded',
    price: 999,
    host: sampleHostC,
    cover: { bg: '#e8dcc4', fg: '#173b2e', motif: 'rupee' },
    publishedAt: '2026-11-05',
    learn: ['What the repo rate does', 'How inflation is measured', 'Reading the Union Budget'],
    curriculum: [
      {
        title: 'The basics',
        lessons: [
          { title: 'What the RBI does', mins: 11, preview: true },
          { title: 'Inflation and CPI', mins: 14 },
          { title: 'Budget day', mins: 16 },
        ],
      },
    ],
  },
  {
    slug: 'crypto-without-hype',
    title: 'Crypto without the Hype',
    summary: 'Bitcoin, wallets, exchanges and Indian tax rules, minus the moon talk.',
    topic: 'Crypto',
    level: 'Intermediate',
    language: 'English',
    format: 'Recorded',
    price: 1999,
    fullPrice: 2499,
    host: sampleHostC,
    cover: { bg: '#2d5a45', fg: '#f4efe4', motif: 'coin' },
    publishedAt: '2026-11-28',
    learn: ['How a blockchain works', 'Keeping a wallet safe', 'The 30% tax and 1% TDS'],
    curriculum: [
      {
        title: 'How it works',
        lessons: [
          { title: 'Blocks and keys', mins: 15, preview: true },
          { title: 'Wallets and exchanges', mins: 17 },
        ],
      },
      {
        title: 'In India',
        lessons: [{ title: 'Tax rules', mins: 13 }],
      },
    ],
  },
];

export const courses: Course[] = import.meta.env.DEV ? sampleCourses : sampleCourses;

export function lessonCount(course: Course): number {
  let count = 0;
  for (const module of course.curriculum) {
    count += module.lessons.length;
  }
  return count;
}

export function totalMinutes(course: Course): number {
  let total = 0;
  for (const module of course.curriculum) {
    for (const lesson of module.lessons) {
      total += lesson.mins;
    }
  }
  return total;
}

/** "45 min" or "2h 10m" */
export function formatDuration(mins: number): string {
  if (mins < 60) {
    return `${mins} min`;
  }
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  if (rest === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${rest}m`;
}

/** "₹2,499" or "Free" */
export function formatPrice(rupees: number): string {
  if (rupees === 0) {
    return 'Free';
  }
  return `₹${rupees.toLocaleString('en-IN')}`;
}
