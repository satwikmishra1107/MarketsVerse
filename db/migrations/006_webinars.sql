-- Webinars that educators create, and the members who save a seat.
-- An admin approves each webinar. On the day, the host confirms by email; a webinar whose
-- host hasn't confirmed by 30 minutes before the start is cancelled and counts as a no-show.

CREATE TABLE webinars (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  -- The webinar's address: /webinars/<slug>
  slug VARCHAR(100) NOT NULL,
  educator_id VARCHAR(36) NOT NULL,
  title VARCHAR(140) NOT NULL,
  summary VARCHAR(400) NOT NULL,
  -- Longer description, one paragraph per line. Optional.
  about TEXT NULL,
  topic VARCHAR(60) NOT NULL,
  -- What attendees will learn, as a JSON list of short lines
  learn JSON NOT NULL,
  -- Stored in UTC; shown in IST
  starts_at DATETIME NOT NULL,
  duration_mins SMALLINT UNSIGNED NOT NULL,
  -- Only shown to people who saved a seat, once the host has confirmed
  meet_url VARCHAR(200) NOT NULL,
  status ENUM('pending', 'approved', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending',
  review_comment TEXT NULL,
  reviewed_by VARCHAR(36) NULL,
  reviewed_at TIMESTAMP NULL, 
  -- The secret in the "Confirm I'll be there" email link
  confirm_token CHAR(32) NOT NULL,
  host_confirmed_at TIMESTAMP NULL,
  -- Why a webinar was cancelled: the host never confirmed, or the host cancelled it themselves
  cancel_reason ENUM('no_confirmation', 'host') NULL,
  cancelled_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY webinars_slug (slug),
  UNIQUE KEY webinars_confirm_token (confirm_token),
  KEY webinars_by_status (status, starts_at),
  KEY webinars_by_educator (educator_id, starts_at),
  CONSTRAINT webinars_educator FOREIGN KEY (educator_id) REFERENCES `user` (id) ON DELETE CASCADE,
  CONSTRAINT webinars_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES `user` (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row per member per webinar. Names and emails stay in the user table.
CREATE TABLE webinar_signups (
  webinar_id INT UNSIGNED NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (webinar_id, user_id),
  KEY webinar_signups_by_user (user_id),
  CONSTRAINT webinar_signups_webinar FOREIGN KEY (webinar_id) REFERENCES webinars (id) ON DELETE CASCADE,
  CONSTRAINT webinar_signups_user FOREIGN KEY (user_id) REFERENCES `user` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
