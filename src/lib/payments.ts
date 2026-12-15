// Course payments and enrollments.
//
// Payments are simulated until Razorpay is set up: a payment only succeeds when the person types
// the test passcode from the PAYMENT_TEST_PASSCODE environment variable. Anything else is declined.
// Without that variable, every payment is declined, so nobody can get a paid course for free.
// When Razorpay arrives, takePayment() is the one function to replace.

import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { RowDataPacket } from 'mysql2';
import { db } from './db';

export type PaymentResult = { ok: true; ref: string } | { ok: false; reason: string };

// True when test payments are switched on for this server
export function testPaymentsEnabled(): boolean {
  return Boolean(process.env.PAYMENT_TEST_PASSCODE);
}

// Compares in constant time, so the passcode can't be guessed from how long a check takes
function matchesPasscode(typed: string): boolean {
  const passcode = process.env.PAYMENT_TEST_PASSCODE;
  if (!passcode) {
    return false;
  }
  const typedBytes = Buffer.from(typed);
  const passcodeBytes = Buffer.from(passcode);
  if (typedBytes.length !== passcodeBytes.length) {
    return false;
  }
  return timingSafeEqual(typedBytes, passcodeBytes);
}

// The simulated payment. Later: create a Razorpay order and verify its signature here.
export function takePayment(passcode: string): PaymentResult {
  if (!testPaymentsEnabled()) {
    return { ok: false, reason: 'Payments aren’t open yet.' };
  }
  if (!matchesPasscode(passcode)) {
    return { ok: false, reason: 'Your payment was declined. No money was taken.' };
  }
  return { ok: true, ref: `test_${randomBytes(8).toString('hex')}` };
}

export async function isEnrolled(userId: string, courseSlug: string): Promise<boolean> {
  const [rows] = await db.query<RowDataPacket[]>('SELECT 1 FROM course_enrollments WHERE user_id = ? AND course_slug = ?', [userId, courseSlug]);
  return rows.length > 0;
}

// The courses someone is enrolled in, newest first. For their "My courses" page.
export async function listEnrollments(userId: string): Promise<{ courseSlug: string; enrolledAt: Date }[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    'SELECT course_slug, created_at FROM course_enrollments WHERE user_id = ? ORDER BY created_at DESC',
    [userId],
  );
  return rows.map((row) => ({ courseSlug: row.course_slug, enrolledAt: row.created_at }));
}

// INSERT IGNORE: enrolling twice keeps the first record
export async function enroll(userId: string, courseSlug: string, amountPaid: number, paymentRef: string | null) {
  await db.query('INSERT IGNORE INTO course_enrollments (user_id, course_slug, amount_paid, payment_ref) VALUES (?, ?, ?, ?)', [
    userId,
    courseSlug,
    amountPaid,
    paymentRef,
  ]);
  // EMAIL: receipt / welcome to the course
}
