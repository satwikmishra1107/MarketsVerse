-- Who has bought (or started, if free) which course. Courses aren't in the database yet,
-- so they're referred to by their address (slug).
-- Until Razorpay is set up, payments are simulated with a test passcode (see src/lib/payments.ts).

CREATE TABLE course_enrollments (
  user_id VARCHAR(36) NOT NULL,
  course_slug VARCHAR(100) NOT NULL,
  -- In rupees, taxes included. 0 for free courses.
  amount_paid INT UNSIGNED NOT NULL,
  -- The payment's reference: 'test_…' for simulated payments, Razorpay's payment id later, NULL when free
  payment_ref VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, course_slug),
  KEY course_enrollments_by_course (course_slug),
  CONSTRAINT course_enrollments_user FOREIGN KEY (user_id) REFERENCES `user` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
