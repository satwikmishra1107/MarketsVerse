-- Applications for a role, e.g. someone applying to be a webinar mentor (the 'host' role).

CREATE TABLE role_requests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id VARCHAR(36) NOT NULL,
  role_id INT UNSIGNED NOT NULL,
  -- The form answers, kept as JSON so each role's form can ask different questions
  answers JSON NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  -- 1 while pending, NULL once reviewed. The unique key below then allows
  -- only one pending request per person per role, but any number of old ones.
  is_pending TINYINT(1) NULL DEFAULT 1,
  review_comment TEXT NULL,
  reviewed_by VARCHAR(36) NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY role_requests_one_pending (user_id, role_id, is_pending),
  KEY role_requests_by_status (status, role_id),
  CONSTRAINT role_requests_user FOREIGN KEY (user_id) REFERENCES `user` (id) ON DELETE CASCADE,
  CONSTRAINT role_requests_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
  CONSTRAINT role_requests_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES `user` (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
