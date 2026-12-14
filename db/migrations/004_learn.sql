-- Learn: modules, the chapters inside them, and the images used in chapters.
-- Writers and admins add these from the Learn pages.

CREATE TABLE learn_modules (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  -- The module's address: /learn/<slug>
  slug VARCHAR(80) NOT NULL,
  title VARCHAR(120) NOT NULL,
  summary TEXT NOT NULL,
  -- The module's colour (a CSS colour) and its small drawing
  color VARCHAR(40) NOT NULL,
  motif VARCHAR(20) NOT NULL,
  -- Order on the Learn page; module numbers come from this
  position INT UNSIGNED NOT NULL,
  created_by VARCHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY learn_modules_slug (slug),
  CONSTRAINT learn_modules_created_by FOREIGN KEY (created_by) REFERENCES `user` (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE learn_chapters (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  module_id INT UNSIGNED NOT NULL,
  -- The chapter's address: /learn/<module slug>/<slug>. Only unique inside its module.
  slug VARCHAR(80) NOT NULL,
  title VARCHAR(160) NOT NULL,
  -- The Markdown the writer uploaded, and the page made from it when it was saved
  body_md MEDIUMTEXT NOT NULL,
  body_html MEDIUMTEXT NOT NULL,
  -- The first lines, shown in the module's chapter list
  excerpt VARCHAR(300) NOT NULL DEFAULT '',
  position INT UNSIGNED NOT NULL,
  -- Drafts are only shown to writers and admins
  published TINYINT(1) NOT NULL DEFAULT 0,
  created_by VARCHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY learn_chapters_slug (module_id, slug),
  KEY learn_chapters_order (module_id, position),
  CONSTRAINT learn_chapters_module FOREIGN KEY (module_id) REFERENCES learn_modules (id) ON DELETE CASCADE,
  CONSTRAINT learn_chapters_created_by FOREIGN KEY (created_by) REFERENCES `user` (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Images uploaded with a chapter, already shrunk and turned into WebP.
-- Public, so not encrypted. Each has a random id, so a replaced image gets a new address.
CREATE TABLE chapter_images (
  id CHAR(16) NOT NULL,
  chapter_id INT UNSIGNED NOT NULL,
  -- The name used in the Markdown, e.g. candles.png (lowercase), to match image lines to files
  file_name VARCHAR(200) NOT NULL,
  width INT UNSIGNED NOT NULL,
  height INT UNSIGNED NOT NULL,
  size INT UNSIGNED NOT NULL,
  data MEDIUMBLOB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY chapter_images_name (chapter_id, file_name),
  CONSTRAINT chapter_images_chapter FOREIGN KEY (chapter_id) REFERENCES learn_chapters (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
