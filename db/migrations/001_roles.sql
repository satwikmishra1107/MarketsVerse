-- Roles live in their own tables, so one person can have several roles.

CREATE TABLE roles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO roles (name) VALUES ('admin'), ('host'), ('writer');

-- Who has which role. A member is anyone with no rows here.
CREATE TABLE user_roles (
  user_id VARCHAR(36) NOT NULL,
  role_id INT UNSIGNED NOT NULL,
  granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  granted_by VARCHAR(36) NULL,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT user_roles_user FOREIGN KEY (user_id) REFERENCES `user` (id) ON DELETE CASCADE,
  CONSTRAINT user_roles_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
  CONSTRAINT user_roles_granted_by FOREIGN KEY (granted_by) REFERENCES `user` (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The first admin is added by hand; everyone after that is added from the admin panel.
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM `user` u JOIN roles r ON r.name = 'admin'
WHERE u.email = 'myhp1107@gmail.com';

-- The old single-role column is replaced by user_roles.
ALTER TABLE `user` DROP COLUMN role;
