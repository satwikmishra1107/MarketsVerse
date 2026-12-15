// Webinars: educators create them, an admin approves them, members save a seat.
// On the day, the host confirms by email. If they haven't confirmed by 30 minutes before
// the start, the webinar is cancelled and shows up for the admin as a no-show.
//
// EMAIL (see the Resend to-do): a scheduled job (cron) will send
//   - the host's "Confirm I'll be there" email 2 hours before (link: confirmUrl below)
//   - a last warning 1 hour before, if they still haven't confirmed
//   - an apology to everyone signed up when cancelNoShows() cancels a webinar

import { randomBytes } from 'node:crypto';
import type { ImageMetadata } from 'astro';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from './db';
import { headlineOf, uploadIdsOf } from './application-form';
import { slugify } from './learn';

// ---------- Rules ----------

export const TOPICS = [
  'Stocks',
  'Technical Analysis',
  'Fundamental Analysis',
  'Derivatives',
  'Mutual Funds',
  'Macro',
  'Crypto',
  'Personal Finance',
  'Careers',
  'AI and Finance',
];

export const DURATIONS = [30, 45, 60, 90, 120];

// A webinar must be created at least this far ahead
export const MIN_HOURS_AHEAD = 24;

// ...and no further ahead than this
export const MAX_DAYS_AHEAD = 365;

// A host who hasn't confirmed by this many minutes before the start loses the webinar
export const CANCEL_MINUTES_BEFORE = 30;

const MINUTE = 60_000;

// ---------- Types ----------

export interface Host {
  name: string;
  role: string;
  /** A photo bundled with the site (sample data) */
  photo?: ImageMetadata;
  /** A photo served by the site, e.g. an educator's approved application photo */
  photoUrl?: string;
  bio?: string;
}

export type WebinarStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type CancelReason = 'no_confirmation' | 'host';

export interface Webinar {
  id: number;
  slug: string;
  educatorId: string;
  educatorEmail: string;
  title: string;
  summary: string;
  /** One string per paragraph; empty when the host didn't write more than the summary */
  about: string[];
  topic: string;
  learn: string[];
  startsAt: Date;
  durationMins: number;
  meetUrl: string;
  status: WebinarStatus;
  reviewComment: string | null;
  reviewedAt: Date | null;
  hostConfirmedAt: Date | null;
  cancelReason: CancelReason | null;
  cancelledAt: Date | null;
  createdAt: Date;
  enrolled: number;
  host: Host;
}

// ---------- Reading ----------

// The host's details come from their user account and their approved educator application.
// The application (and so the photo) only counts while they still have the educator role,
// since the public photo address stops working once the role is removed.
const webinarColumns = `
  webinars.*,
  educator.name AS educator_name,
  educator.email AS educator_email,
  (SELECT COUNT(*) FROM webinar_signups WHERE webinar_signups.webinar_id = webinars.id) AS enrolled,
  (SELECT role_requests.answers
     FROM role_requests
     JOIN roles ON roles.id = role_requests.role_id
     JOIN user_roles ON user_roles.user_id = role_requests.user_id AND user_roles.role_id = roles.id
     WHERE role_requests.user_id = webinars.educator_id AND roles.name = 'educator' AND role_requests.status = 'approved'
     ORDER BY role_requests.reviewed_at DESC
     LIMIT 1) AS educator_answers
  FROM webinars
  JOIN user AS educator ON educator.id = webinars.educator_id`;

// MariaDB stores JSON as text, so it can come back as a string
function parseJson(value: unknown): unknown {
  if (typeof value === 'string') {
    return JSON.parse(value);
  }
  return value;
}

function toWebinar(row: RowDataPacket): Webinar {
  const host: Host = { name: row.educator_name, role: 'Educator' };
  if (row.educator_answers) {
    const answers = parseJson(row.educator_answers) as Record<string, unknown>;
    const headline = headlineOf(answers);
    if (headline) {
      host.role = headline;
    }
    if (uploadIdsOf(answers).photo) {
      host.photoUrl = `/api/hosts/${row.educator_id}/photo`;
    }
  }

  let about: string[] = [];
  if (row.about) {
    about = String(row.about)
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  return {
    id: row.id,
    slug: row.slug,
    educatorId: row.educator_id,
    educatorEmail: row.educator_email,
    title: row.title,
    summary: row.summary,
    about,
    topic: row.topic,
    learn: parseJson(row.learn) as string[],
    startsAt: row.starts_at,
    durationMins: row.duration_mins,
    meetUrl: row.meet_url,
    status: row.status,
    reviewComment: row.review_comment,
    reviewedAt: row.reviewed_at,
    hostConfirmedAt: row.host_confirmed_at,
    cancelReason: row.cancel_reason,
    cancelledAt: row.cancelled_at,
    createdAt: row.created_at,
    enrolled: Number(row.enrolled),
    host,
  };
}

// Cancels approved webinars whose host hasn't confirmed by 30 minutes before the start.
// Runs at the top of every webinar page, so the rule holds even without a background job.
// Returns the webinars it cancelled, so the email job can send the apologies.
export async function cancelNoShows(): Promise<number[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT id FROM webinars
     WHERE status = 'approved' AND host_confirmed_at IS NULL
       AND starts_at <= UTC_TIMESTAMP() + INTERVAL ? MINUTE`,
    [CANCEL_MINUTES_BEFORE],
  );
  if (rows.length === 0) {
    return [];
  }
  const ids = rows.map((row) => row.id as number);
  // The status check again, in case the host confirmed in the last moment
  await db.query(
    `UPDATE webinars SET status = 'cancelled', cancel_reason = 'no_confirmation', cancelled_at = CURRENT_TIMESTAMP
     WHERE id IN (?) AND status = 'approved' AND host_confirmed_at IS NULL`,
    [ids],
  );
  // EMAIL: apology to everyone signed up to these webinars
  return ids;
}

// Approved webinars that haven't finished yet, soonest first. For the public list.
export async function listUpcoming(): Promise<Webinar[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT ${webinarColumns}
     WHERE webinars.status = 'approved'
       AND webinars.starts_at + INTERVAL webinars.duration_mins MINUTE > UTC_TIMESTAMP()
     ORDER BY webinars.starts_at`,
  );
  return rows.map(toWebinar);
}

export async function getWebinarBySlug(slug: string): Promise<Webinar | null> {
  const [rows] = await db.query<RowDataPacket[]>(`SELECT ${webinarColumns} WHERE webinars.slug = ?`, [slug]);
  if (rows.length === 0) {
    return null;
  }
  return toWebinar(rows[0]);
}

export async function getWebinarById(id: number): Promise<Webinar | null> {
  const [rows] = await db.query<RowDataPacket[]>(`SELECT ${webinarColumns} WHERE webinars.id = ?`, [id]);
  if (rows.length === 0) {
    return null;
  }
  return toWebinar(rows[0]);
}

// One educator's webinars, newest start first. For their "My webinars" page.
export async function listForEducator(educatorId: string): Promise<Webinar[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT ${webinarColumns} WHERE webinars.educator_id = ? ORDER BY webinars.starts_at DESC`,
    [educatorId],
  );
  return rows.map(toWebinar);
}

// Every webinar, for the admin page. Waiting ones oldest first, the rest newest first.
export async function listForAdmin(): Promise<Webinar[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT ${webinarColumns}
     ORDER BY webinars.status = 'pending' DESC,
              CASE WHEN webinars.status = 'pending' THEN webinars.created_at END ASC,
              webinars.starts_at DESC`,
  );
  return rows.map(toWebinar);
}

// Webinars someone saved a seat in, newest start first. For their "My webinars" page.
export async function listSeatsForUser(userId: string): Promise<Webinar[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT ${webinarColumns}
     JOIN webinar_signups ON webinar_signups.webinar_id = webinars.id AND webinar_signups.user_id = ?
     ORDER BY webinars.starts_at DESC`,
    [userId],
  );
  return rows.map(toWebinar);
}

// An educator's webinars that are still to come (waiting for review or approved, not yet finished).
// Shown as a warning before an admin removes their educator role.
export async function listUpcomingForEducator(educatorId: string): Promise<Webinar[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT ${webinarColumns}
     WHERE webinars.educator_id = ? AND webinars.status IN ('pending', 'approved')
       AND webinars.starts_at + INTERVAL webinars.duration_mins MINUTE > UTC_TIMESTAMP()
     ORDER BY webinars.starts_at`,
    [educatorId],
  );
  return rows.map(toWebinar);
}

// Deletes those same webinars, with their seats. Used when an admin removes the educator role anyway.
export async function deleteUpcomingForEducator(educatorId: string) {
  await db.query(
    `DELETE FROM webinars
     WHERE educator_id = ? AND status IN ('pending', 'approved')
       AND starts_at + INTERVAL duration_mins MINUTE > UTC_TIMESTAMP()`,
    [educatorId],
  );
  // EMAIL: before deleting, collect who had a seat and tell them the webinar won't happen
}

export async function countPendingWebinars(): Promise<number> {
  const [rows] = await db.query<RowDataPacket[]>(`SELECT COUNT(*) AS total FROM webinars WHERE status = 'pending'`);
  return Number(rows[0].total);
}

// ---------- Where a webinar stands right now ----------

export function endsAt(webinar: Webinar): Date {
  return new Date(webinar.startsAt.getTime() + webinar.durationMins * MINUTE);
}

export function hasEnded(webinar: Webinar, now = Date.now()): boolean {
  return endsAt(webinar).getTime() <= now;
}

export function hasStarted(webinar: Webinar, now = Date.now()): boolean {
  return webinar.startsAt.getTime() <= now;
}

// Seats can be saved on approved webinars until they start
export function isOpenForSeats(webinar: Webinar, now = Date.now()): boolean {
  return webinar.status === 'approved' && !hasStarted(webinar, now);
}

// Attendees get the Meet link from 30 minutes before the start until it ends.
// By then an unconfirmed webinar has already been cancelled, so the link is never shown for one.
export function canShowMeetLink(webinar: Webinar, now = Date.now()): boolean {
  const revealAt = webinar.startsAt.getTime() - CANCEL_MINUTES_BEFORE * MINUTE;
  const isConfirmed = webinar.status === 'approved' && webinar.hostConfirmedAt !== null;
  return isConfirmed && now >= revealAt && !hasEnded(webinar, now);
}

// Hosts can change a webinar until it's approved; after that only cancel it
export function canEdit(webinar: Webinar): boolean {
  return webinar.status === 'pending' || webinar.status === 'rejected';
}

export function canCancel(webinar: Webinar, now = Date.now()): boolean {
  const isLive = webinar.status === 'pending' || webinar.status === 'approved';
  return isLive && !hasStarted(webinar, now);
}

// ---------- The form ----------

export interface WebinarValues {
  title: string;
  summary: string;
  about: string;
  topic: string;
  /** One line per item */
  learn: string;
  /** As typed in the form, in IST: 2026-12-20T19:00 */
  startsAt: string;
  durationMins: string;
  meetUrl: string;
}

export function emptyWebinarValues(): WebinarValues {
  return { title: '', summary: '', about: '', topic: '', learn: '', startsAt: '', durationMins: '60', meetUrl: '' };
}

// "2026-12-20T19:00" typed in IST → the moment it means.
// Dates that don't exist, like 31 February, give null instead of quietly becoming 3 March.
export function parseIstInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}:00+05:30`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  // Turned back into the same text only if every part was a real date and time
  if (toIstInput(date) !== value) {
    return null;
  }
  return date;
}

// The other way round, to fill the form when editing
export function toIstInput(date: Date): string {
  const ist = new Date(date.getTime() + 330 * MINUTE);
  return ist.toISOString().slice(0, 16);
}

// The earliest start the form accepts right now, for the date picker's min
export function earliestStartInput(now = Date.now()): string {
  return toIstInput(new Date(now + MIN_HOURS_AHEAD * 60 * MINUTE));
}

// The latest start the form accepts right now, for the date picker's max
export function latestStartInput(now = Date.now()): string {
  return toIstInput(new Date(now + MAX_DAYS_AHEAD * 24 * 60 * MINUTE));
}

function learnLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.replace(/^[-•*\s]+/, '').trim())
    .filter((line) => line.length > 0);
}

// meet.google.com/abc-defg-hij
function isMeetLink(value: string): boolean {
  if (!URL.canParse(value)) {
    return false;
  }
  const url = new URL(value);
  return url.protocol === 'https:' && url.hostname === 'meet.google.com' && /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(url.pathname);
}

// Reads and checks the webinar form
export function readWebinarForm(form: FormData, now = Date.now()): { values: WebinarValues; errors: Record<string, string> } {
  const text = (name: string) => String(form.get(name) ?? '').trim();
  const values: WebinarValues = {
    title: text('title'),
    summary: text('summary'),
    about: text('about'),
    topic: text('topic'),
    learn: text('learn'),
    startsAt: text('startsAt'),
    durationMins: text('durationMins'),
    meetUrl: text('meetUrl'),
  };
  const errors: Record<string, string> = {};

  if (!values.title) {
    errors.title = 'Give the webinar a title.';
  } else if (values.title.length > 140) {
    errors.title = 'Keep the title under 140 characters.';
  } else if (!slugify(values.title)) {
    errors.title = 'Use some letters or numbers in the title.';
  }

  if (!values.summary) {
    errors.summary = 'Write one or two sentences on what the webinar covers.';
  } else if (values.summary.length > 400) {
    errors.summary = 'Keep the summary under 400 characters.';
  }

  if (values.about.length > 4000) {
    errors.about = 'Keep this under 4,000 characters.';
  }

  if (!TOPICS.includes(values.topic)) {
    errors.topic = 'Pick a topic.';
  }

  const learn = learnLines(values.learn);
  if (learn.length < 2) {
    errors.learn = 'Add at least two things people will learn, one per line.';
  } else if (learn.length > 8) {
    errors.learn = 'Keep it to eight lines or fewer.';
  } else if (learn.some((line) => line.length > 160)) {
    errors.learn = 'Keep each line under 160 characters.';
  }

  const startsAt = parseIstInput(values.startsAt);
  if (!values.startsAt) {
    errors.startsAt = 'Pick the date and time.';
  } else if (!startsAt) {
    errors.startsAt = 'That date doesn’t exist. Check the day and month.';
  } else if (startsAt.getTime() > now + MAX_DAYS_AHEAD * 24 * 60 * MINUTE) {
    errors.startsAt = 'Webinars can be scheduled up to a year ahead.';
  } else if (startsAt.getTime() < now + MIN_HOURS_AHEAD * 60 * MINUTE) {
    errors.startsAt = `Webinars need to be created at least ${MIN_HOURS_AHEAD} hours ahead.`;
  }

  if (!DURATIONS.includes(Number(values.durationMins))) {
    errors.durationMins = 'Pick how long it runs.';
  }

  if (!values.meetUrl) {
    errors.meetUrl = 'Paste the Google Meet link for this webinar.';
  } else if (!isMeetLink(values.meetUrl)) {
    errors.meetUrl = 'This doesn’t look like a Google Meet link. It should look like https://meet.google.com/abc-defg-hij';
  }

  return { values, errors };
}

// ---------- Saving ----------

// A readable address that can't clash: the title plus a few random letters
function makeSlug(title: string): string {
  const suffix = randomBytes(3).toString('hex');
  return `${slugify(title).slice(0, 90)}-${suffix}`;
}

function rowValues(values: WebinarValues) {
  return {
    title: values.title,
    summary: values.summary,
    about: values.about || null,
    topic: values.topic,
    learn: JSON.stringify(learnLines(values.learn)),
    starts_at: parseIstInput(values.startsAt),
    duration_mins: Number(values.durationMins),
    meet_url: values.meetUrl,
  };
}

// Saves a new webinar for review. Returns its id.
export async function createWebinar(values: WebinarValues, educatorId: string): Promise<number> {
  const [result] = await db.query<ResultSetHeader>('INSERT INTO webinars SET ?', [
    {
      ...rowValues(values),
      slug: makeSlug(values.title),
      educator_id: educatorId,
      confirm_token: randomBytes(16).toString('hex'),
    },
  ]);
  // EMAIL (optional): tell the admins a webinar is waiting for review
  return result.insertId;
}

// Changes a webinar that hasn't been approved yet, and sends it back for review.
// Returns false if it was approved or cancelled in the meantime.
export async function updateWebinar(id: number, educatorId: string, values: WebinarValues): Promise<boolean> {
  const [result] = await db.query<ResultSetHeader>(
    `UPDATE webinars SET ?, status = 'pending', review_comment = NULL, reviewed_by = NULL, reviewed_at = NULL
     WHERE id = ? AND educator_id = ? AND status IN ('pending', 'rejected')`,
    [rowValues(values), id, educatorId],
  );
  return result.affectedRows > 0;
}

// The host calls off their own webinar before it starts
export async function cancelByHost(id: number, educatorId: string): Promise<boolean> {
  const [result] = await db.query<ResultSetHeader>(
    `UPDATE webinars SET status = 'cancelled', cancel_reason = 'host', cancelled_at = CURRENT_TIMESTAMP
     WHERE id = ? AND educator_id = ? AND status IN ('pending', 'approved') AND starts_at > UTC_TIMESTAMP()`,
    [id, educatorId],
  );
  // EMAIL: tell everyone signed up that it's cancelled
  return result.affectedRows > 0;
}

// Approve or reject a waiting webinar. Returns false if someone already reviewed it.
export async function reviewWebinar(id: number, decision: 'approved' | 'rejected', comment: string, reviewerId: string): Promise<boolean> {
  const [result] = await db.query<ResultSetHeader>(
    `UPDATE webinars SET status = ?, review_comment = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
     WHERE id = ? AND status = 'pending'`,
    [decision, comment || null, reviewerId, id],
  );
  // EMAIL: tell the host it was approved, or rejected with the note
  return result.affectedRows > 0;
}

// ---------- The host's confirmation ----------

// The link in the "Confirm I'll be there" email
export function confirmUrl(token: string, site: URL): string {
  return new URL(`/webinars/confirm?token=${token}`, site).href;
}

export async function getWebinarByToken(token: string): Promise<Webinar | null> {
  if (!/^[0-9a-f]{32}$/.test(token)) {
    return null;
  }
  const [rows] = await db.query<RowDataPacket[]>(`SELECT ${webinarColumns} WHERE webinars.confirm_token = ?`, [token]);
  if (rows.length === 0) {
    return null;
  }
  return toWebinar(rows[0]);
}

// Marks the host as confirmed. Only works while the webinar is approved and not yet past the cut-off.
export async function confirmHost(token: string): Promise<boolean> {
  const [result] = await db.query<ResultSetHeader>(
    `UPDATE webinars SET host_confirmed_at = CURRENT_TIMESTAMP
     WHERE confirm_token = ? AND status = 'approved' AND host_confirmed_at IS NULL
       AND starts_at > UTC_TIMESTAMP() + INTERVAL ? MINUTE`,
    [token, CANCEL_MINUTES_BEFORE],
  );
  return result.affectedRows > 0;
}

// ---------- Seats ----------

export async function isSignedUp(webinarId: number, userId: string): Promise<boolean> {
  const [rows] = await db.query<RowDataPacket[]>('SELECT 1 FROM webinar_signups WHERE webinar_id = ? AND user_id = ?', [webinarId, userId]);
  return rows.length > 0;
}

// INSERT IGNORE: saving a seat twice does nothing
export async function saveSeat(webinarId: number, userId: string) {
  await db.query('INSERT IGNORE INTO webinar_signups (webinar_id, user_id) VALUES (?, ?)', [webinarId, userId]);
  // EMAIL: confirmation with the webinar details and an add-to-calendar link
}

export async function giveUpSeat(webinarId: number, userId: string) {
  await db.query('DELETE FROM webinar_signups WHERE webinar_id = ? AND user_id = ?', [webinarId, userId]);
}

export interface Signup {
  name: string;
  email: string;
  signedUpAt: Date;
}

// Everyone signed up, earliest first. For the admin page.
export async function listSignups(webinarId: number): Promise<Signup[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT user.name, user.email, webinar_signups.created_at
     FROM webinar_signups
     JOIN user ON user.id = webinar_signups.user_id
     WHERE webinar_signups.webinar_id = ?
     ORDER BY webinar_signups.created_at`,
    [webinarId],
  );
  return rows.map((row) => ({ name: row.name, email: row.email, signedUpAt: row.created_at }));
}

// ---------- Showing dates ----------

const ist = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options });

export function formatWhen(webinar: Webinar) {
  const date = webinar.startsAt;
  return {
    day: ist({ day: 'numeric' }).format(date),
    month: ist({ month: 'short' }).format(date),
    weekday: ist({ weekday: 'long' }).format(date),
    date: ist({ weekday: 'short', day: 'numeric', month: 'short' }).format(date),
    time: `${ist({ hour: 'numeric', minute: '2-digit', hour12: true }).format(date).toUpperCase()} IST`,
  };
}

const compact = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');

// Google Calendar "add event" link
export function calendarUrl(webinar: Webinar, pageUrl: string): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${webinar.title} · MarketsVerse`,
    dates: `${compact(webinar.startsAt)}/${compact(endsAt(webinar))}`,
    details: `${webinar.summary}\n\nDetails and joining link: ${pageUrl}`,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
