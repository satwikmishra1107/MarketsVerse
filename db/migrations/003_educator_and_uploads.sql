-- 'host' becomes 'educator': one role for both webinars and courses.
-- Only the name changes, so current hosts and their applications carry over.
UPDATE roles SET name = 'educator' WHERE name = 'host';

-- Mentors can post in MarketMate.
INSERT INTO roles (name) VALUES ('mentor');

-- Files sent with an application: a profile photo and a government ID.
-- Stored encrypted. Only admins and the person who uploaded a file can open it.
CREATE TABLE uploads (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id VARCHAR(36) NOT NULL,
  kind ENUM('photo', 'government_id') NOT NULL,
  mime VARCHAR(100) NOT NULL,
  size INT UNSIGNED NOT NULL,
  data MEDIUMBLOB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY uploads_by_user (user_id),
  CONSTRAINT uploads_user FOREIGN KEY (user_id) REFERENCES `user` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
