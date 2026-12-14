-- Writers now paste images straight into the chapter text, so an image is saved
-- before its chapter is. It has no chapter until the chapter is saved, and leftovers
-- that never get one are removed after a day.

-- A plain index on the chapter first, since the foreign key needs one once the unique key below is gone
ALTER TABLE chapter_images ADD KEY chapter_images_by_chapter (chapter_id, created_at);

-- Pasted images are often all called "image.png", so names no longer need to be unique
ALTER TABLE chapter_images DROP INDEX chapter_images_name;

ALTER TABLE chapter_images MODIFY chapter_id INT UNSIGNED NULL;

ALTER TABLE chapter_images
  ADD COLUMN uploaded_by VARCHAR(36) NULL AFTER chapter_id,
  ADD CONSTRAINT chapter_images_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES `user` (id) ON DELETE SET NULL;
