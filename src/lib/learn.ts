import { randomBytes } from 'node:crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import sharp from 'sharp';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import { visit, SKIP } from 'unist-util-visit';
import { db } from './db';
import type { MotifKind } from './motifs';

// ---------- Who can write ----------

// Writers and admins can add and change modules and chapters
export function canEditLearn(locals: App.Locals): boolean {
  return locals.roles.includes('writer') || locals.roles.includes('admin');
}

interface PageContext {
  locals: App.Locals;
  url: URL;
  redirect: (path: string) => Response;
}

// Put at the top of a writers-only page:
//   const blocked = requireWriter(Astro);
//   if (blocked) return blocked;
// Not signed in → sign-in page. Signed in but not a writer or admin → the Learn page.
export function requireWriter(page: PageContext): Response | null {
  if (!page.locals.user) {
    return page.redirect(`/signin?next=${encodeURIComponent(page.url.pathname)}`);
  }
  if (!canEditLearn(page.locals)) {
    return page.redirect('/learn');
  }
  return null;
}

// ---------- Choices for a module's look ----------

export const MODULE_COLORS = [
  { name: 'Green', value: 'oklch(0.6 0.13 152)' },
  { name: 'Blue', value: 'oklch(0.62 0.1 240)' },
  { name: 'Mustard', value: 'oklch(0.72 0.13 85)' },
  { name: 'Coral', value: 'oklch(0.66 0.12 20)' },
  { name: 'Orange', value: 'oklch(0.68 0.13 55)' },
  { name: 'Violet', value: 'oklch(0.6 0.09 290)' },
  { name: 'Teal', value: 'oklch(0.6 0.08 195)' },
  { name: 'Olive', value: 'oklch(0.66 0.1 125)' },
];

export const MODULE_MOTIFS: { name: string; value: MotifKind }[] = [
  { name: 'Rising line', value: 'line' },
  { name: 'Bar chart', value: 'bars' },
  { name: 'Candlesticks', value: 'candles' },
  { name: 'Rupee', value: 'rupee' },
  { name: 'Pie chart', value: 'pie' },
  { name: 'Shield', value: 'shield' },
  { name: 'Sparkle', value: 'spark' },
  { name: 'Coin', value: 'coin' },
  { name: 'Bell', value: 'bell' },
];

// ---------- Addresses ----------

// These words are used by our own pages, so a module or chapter can't take them
const TAKEN_MODULE_SLUGS = ['new', 'images'];
const TAKEN_CHAPTER_SLUGS = ['new', 'edit'];

// "Futures & Options: Part 1" → "futures-options-part-1"
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}

// ---------- Modules ----------

export interface LearnModule {
  id: number;
  slug: string;
  title: string;
  summary: string;
  color: string;
  motif: MotifKind;
  position: number;
  chapterCount: number;
  publishedCount: number;
}

function toModule(row: RowDataPacket): LearnModule {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    color: row.color,
    motif: row.motif,
    position: row.position,
    chapterCount: Number(row.chapterCount ?? 0),
    publishedCount: Number(row.publishedCount ?? 0),
  };
}

// All modules in order, with how many chapters each has
export async function listModules(): Promise<LearnModule[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT learn_modules.*, COUNT(learn_chapters.id) AS chapterCount, COALESCE(SUM(learn_chapters.published), 0) AS publishedCount
     FROM learn_modules
     LEFT JOIN learn_chapters ON learn_chapters.module_id = learn_modules.id
     GROUP BY learn_modules.id
     ORDER BY learn_modules.position, learn_modules.id`,
  );
  return rows.map(toModule);
}

export async function getModule(slug: string): Promise<LearnModule | null> {
  const modules = await listModules();
  return modules.find((module) => module.slug === slug) ?? null;
}

// Readers only see modules that have at least one published chapter
export function visibleModules(modules: LearnModule[], canEdit: boolean): LearnModule[] {
  if (canEdit) {
    return modules;
  }
  return modules.filter((module) => module.publishedCount > 0);
}

export interface ModuleValues {
  title: string;
  summary: string;
  color: string;
  motif: string;
}

export function emptyModuleValues(colorIndex: number): ModuleValues {
  const color = MODULE_COLORS[colorIndex % MODULE_COLORS.length].value;
  return { title: '', summary: '', color, motif: 'line' };
}

// Reads and checks the module form
export function readModuleForm(form: FormData): { values: ModuleValues; errors: Record<string, string> } {
  const values: ModuleValues = {
    title: String(form.get('title') ?? '').trim(),
    summary: String(form.get('summary') ?? '').trim(),
    color: String(form.get('color') ?? ''),
    motif: String(form.get('motif') ?? ''),
  };
  const errors: Record<string, string> = {};

  if (!values.title) {
    errors.title = 'Give the module a title.';
  } else if (values.title.length > 120) {
    errors.title = 'Keep the title under 120 characters.';
  } else if (!slugify(values.title)) {
    errors.title = 'Use some letters or numbers in the title.';
  }
  if (!values.summary) {
    errors.summary = 'Write a short description.';
  } else if (values.summary.length > 600) {
    errors.summary = 'Keep the description under 600 characters.';
  }
  if (!MODULE_COLORS.some((color) => color.value === values.color)) {
    errors.color = 'Pick a colour.';
  }
  if (!MODULE_MOTIFS.some((motif) => motif.value === values.motif)) {
    errors.motif = 'Pick a drawing.';
  }
  return { values, errors };
}

// Saves a new module at the end of the list. Returns its slug, or an error message.
export async function createModule(values: ModuleValues, userId: string): Promise<{ slug: string } | { error: string }> {
  const slug = slugify(values.title);
  if (TAKEN_MODULE_SLUGS.includes(slug)) {
    return { error: 'That title is used by the site itself. Try a different one.' };
  }
  const [existing] = await db.query<RowDataPacket[]>('SELECT id FROM learn_modules WHERE slug = ?', [slug]);
  if (existing.length > 0) {
    return { error: 'A module with this title already exists.' };
  }

  await db.query(
    `INSERT INTO learn_modules (slug, title, summary, color, motif, position, created_by)
     SELECT ?, ?, ?, ?, ?, COALESCE(MAX(position), 0) + 1, ? FROM learn_modules`,
    [slug, values.title, values.summary, values.color, values.motif, userId],
  );
  return { slug };
}

// The address stays the same when the title changes, so links to the module keep working
export async function updateModule(moduleId: number, values: ModuleValues) {
  await db.query('UPDATE learn_modules SET title = ?, summary = ?, color = ?, motif = ? WHERE id = ?', [
    values.title,
    values.summary,
    values.color,
    values.motif,
    moduleId,
  ]);
}

// Only empty modules can be deleted, so chapters are never lost by accident
export async function deleteModule(moduleId: number): Promise<boolean> {
  const [result] = await db.query<ResultSetHeader>(
    'DELETE FROM learn_modules WHERE id = ? AND NOT EXISTS (SELECT 1 FROM learn_chapters WHERE module_id = ?)',
    [moduleId, moduleId],
  );
  return result.affectedRows > 0;
}

// ---------- Chapters ----------

export interface ChapterSummary {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  position: number;
  published: boolean;
}

export interface Chapter extends ChapterSummary {
  moduleId: number;
  bodyMd: string;
  bodyHtml: string;
}

function toChapterSummary(row: RowDataPacket): ChapterSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    position: row.position,
    published: row.published === 1,
  };
}

// The module's chapters in order. Readers only get published ones.
export async function listChapters(moduleId: number, includeDrafts: boolean): Promise<ChapterSummary[]> {
  let sql = 'SELECT id, slug, title, excerpt, position, published FROM learn_chapters WHERE module_id = ?';
  if (!includeDrafts) {
    sql += ' AND published = 1';
  }
  sql += ' ORDER BY position, id';
  const [rows] = await db.query<RowDataPacket[]>(sql, [moduleId]);
  return rows.map(toChapterSummary);
}

export async function getChapter(moduleId: number, slug: string): Promise<Chapter | null> {
  const [rows] = await db.query<RowDataPacket[]>('SELECT * FROM learn_chapters WHERE module_id = ? AND slug = ?', [moduleId, slug]);
  if (rows.length === 0) {
    return null;
  }
  const row = rows[0];
  return { ...toChapterSummary(row), moduleId: row.module_id, bodyMd: row.body_md, bodyHtml: row.body_html };
}

export async function setChapterPublished(chapterId: number, published: boolean) {
  await db.query('UPDATE learn_chapters SET published = ? WHERE id = ?', [published ? 1 : 0, chapterId]);
}

export async function deleteChapter(chapterId: number) {
  // Its images go with it (ON DELETE CASCADE)
  await db.query('DELETE FROM learn_chapters WHERE id = ?', [chapterId]);
}

// Swaps a chapter with the one above or below it
export async function moveChapter(moduleId: number, chapterId: number, direction: 'up' | 'down') {
  const chapters = await listChapters(moduleId, true);
  const index = chapters.findIndex((chapter) => chapter.id === chapterId);
  let otherIndex = index + 1;
  if (direction === 'up') {
    otherIndex = index - 1;
  }
  if (index === -1 || otherIndex < 0 || otherIndex >= chapters.length) {
    return;
  }

  // Positions can have gaps, so renumber everything in the new order
  const ordered = [...chapters];
  [ordered[index], ordered[otherIndex]] = [ordered[otherIndex], ordered[index]];
  for (let i = 0; i < ordered.length; i++) {
    await db.query('UPDATE learn_chapters SET position = ? WHERE id = ?', [i + 1, ordered[i].id]);
  }
}

// ---------- For the sitemap ----------

export interface PublicLearnPage {
  path: string;
  updatedAt: Date;
}

// Every module and chapter readers can see, with when it last changed
export async function listPublicLearnPages(): Promise<PublicLearnPage[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT learn_modules.slug AS moduleSlug, learn_modules.updated_at AS moduleUpdatedAt,
            learn_chapters.slug AS chapterSlug, learn_chapters.updated_at AS chapterUpdatedAt
     FROM learn_chapters
     JOIN learn_modules ON learn_modules.id = learn_chapters.module_id
     WHERE learn_chapters.published = 1
     ORDER BY learn_modules.position, learn_chapters.position`,
  );

  const pages: PublicLearnPage[] = [];
  const modulesAdded = new Map<string, PublicLearnPage>();
  for (const row of rows) {
    // A module page changes whenever one of its chapters does, since it lists them
    let modulePage = modulesAdded.get(row.moduleSlug);
    if (!modulePage) {
      modulePage = { path: `/learn/${row.moduleSlug}`, updatedAt: row.moduleUpdatedAt };
      modulesAdded.set(row.moduleSlug, modulePage);
      pages.push(modulePage);
    }
    if (row.chapterUpdatedAt > modulePage.updatedAt) {
      modulePage.updatedAt = row.chapterUpdatedAt;
    }
    pages.push({ path: `/learn/${row.moduleSlug}/${row.chapterSlug}`, updatedAt: row.chapterUpdatedAt });
  }
  return pages;
}

// ---------- Chapter images (pasted into the writing box) ----------

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const IMAGE_FORMATS = ['jpeg', 'png', 'webp', 'gif'];
// Wide enough for a sharp picture in the reading column on a high-resolution screen
const IMAGE_MAX_WIDTH = 1600;
// Images are addressed like /learn/images/3f9a0c1d2b4e5f60.webp
const IMAGE_ADDRESS = /\/learn\/images\/([0-9a-f]{16})\.webp/g;

export interface SavedImage {
  url: string;
  width: number;
  height: number;
}

// Shrinks a pasted image, turns it into WebP and saves it with no chapter yet.
// It's linked to a chapter when that chapter is saved. Returns the image, or an error message.
export async function savePastedImage(value: FormDataEntryValue | null, userId: string): Promise<SavedImage | string> {
  if (!(value instanceof File) || value.size === 0) {
    return 'No image was sent.';
  }
  if (value.size > MAX_IMAGE_BYTES) {
    return 'This image is too big. Keep it under 8 MB.';
  }

  let output;
  try {
    const bytes = Buffer.from(await value.arrayBuffer());
    const metadata = await sharp(bytes).metadata();
    if (!metadata.format || !IMAGE_FORMATS.includes(metadata.format)) {
      return 'Only JPG, PNG, WebP or GIF images can be added.';
    }
    // rotate() turns phone photos the right way up
    output = await sharp(bytes)
      .rotate()
      .resize({ width: IMAGE_MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return 'This file couldn’t be read as an image.';
  }

  const id = randomBytes(8).toString('hex');
  await db.query(
    'INSERT INTO chapter_images (id, chapter_id, uploaded_by, file_name, width, height, size, data) VALUES (?, NULL, ?, ?, ?, ?, ?, ?)',
    [id, userId, value.name.slice(0, 200), output.info.width, output.info.height, output.data.length, output.data],
  );
  return { url: `/learn/images/${id}.webp`, width: output.info.width, height: output.info.height };
}

export async function getChapterImage(id: string): Promise<Buffer | null> {
  const [rows] = await db.query<RowDataPacket[]>('SELECT data FROM chapter_images WHERE id = ?', [id]);
  if (rows.length === 0) {
    return null;
  }
  return rows[0].data;
}

interface StoredImage {
  width: number;
  height: number;
}

// The sizes of the images a piece of Markdown uses, by id. Images that don't exist are left out.
async function imagesUsedBy(markdown: string): Promise<Map<string, StoredImage>> {
  const ids = [...new Set([...markdown.matchAll(IMAGE_ADDRESS)].map((match) => match[1]))];
  const map = new Map<string, StoredImage>();
  if (ids.length === 0) {
    return map;
  }
  const [rows] = await db.query<RowDataPacket[]>('SELECT id, width, height FROM chapter_images WHERE id IN (?)', [ids]);
  for (const row of rows) {
    map.set(row.id, { width: row.width, height: row.height });
  }
  return map;
}

// ---------- Turning Markdown into the chapter page ----------

// Just the parts of the HTML tree we touch
interface HtmlNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HtmlNode[];
}

function textOf(node: HtmlNode): string {
  if (node.type === 'text') {
    return node.value ?? '';
  }
  return (node.children ?? []).map(textOf).join('');
}

export interface Rendered {
  html: string;
  excerpt: string;
  // The first "# Heading", which is the chapter's title
  heading: string;
  // Images that can't be shown: from another website, or no longer on our site
  missingImages: string[];
}

// Markdown → safe HTML. Raw HTML in the text is dropped, and images only load from our own uploads.
export async function renderMarkdown(markdown: string): Promise<Rendered> {
  const images = await imagesUsedBy(markdown);
  let heading = '';
  const missingImages: string[] = [];

  // Gives our images their size and lazy loading, drops any other image,
  // and puts each picture in its own centred block
  function chapterImages() {
    return (tree: HtmlNode) => {
      visit(tree as never, 'element', (node: HtmlNode, index: number | undefined, parent: HtmlNode | undefined) => {
        // The page title is the only h1
        if (node.tagName === 'h1') {
          node.tagName = 'h2';
        }

        if (node.tagName === 'img' && parent && index !== undefined) {
          const src = String(node.properties?.src ?? '');
          const match = /^\/learn\/images\/([0-9a-f]{16})\.webp$/.exec(src);
          let stored: StoredImage | undefined;
          if (match) {
            stored = images.get(match[1]);
          }
          if (!stored) {
            missingImages.push(src || '(an image with no address)');
            parent.children?.splice(index, 1);
            return [SKIP, index];
          }
          node.properties = { ...node.properties, width: stored.width, height: stored.height, loading: 'lazy', decoding: 'async' };
        }
        return undefined;
      });

      // Second pass, once missing images are gone:
      // a paragraph holding only one image becomes a figure, with its title as the caption
      visit(tree as never, 'element', (node: HtmlNode) => {
        if (node.tagName === 'p') {
          const children = (node.children ?? []).filter((child) => !(child.type === 'text' && !child.value?.trim()));
          const only = children[0];
          if (children.length === 1 && only.type === 'element' && only.tagName === 'img') {
            const caption = String(only.properties?.title ?? '').trim();
            node.tagName = 'figure';
            node.children = [only];
            if (caption) {
              node.children.push({ type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: caption }] });
            }
          }
        }
      });
    };
  }

  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeSanitize).use(chapterImages).use(rehypeStringify);

  // The first "# Heading" is the page title, so it's taken out of the text
  const markdownTree = processor.parse(markdown);
  const first = markdownTree.children[0];
  if (first && first.type === 'heading' && first.depth === 1) {
    heading = textOf(first as unknown as HtmlNode).trim();
    markdownTree.children.shift();
  }

  const htmlTree = (await processor.run(markdownTree)) as unknown as HtmlNode;
  const html = processor.stringify(htmlTree as never);

  // The first paragraph, cut to about two lines, for the module's chapter list
  let excerpt = '';
  for (const node of htmlTree.children ?? []) {
    if (node.type === 'element' && node.tagName === 'p') {
      excerpt = textOf(node).replace(/\s+/g, ' ').trim();
      if (excerpt) {
        break;
      }
    }
  }
  if (excerpt.length > 220) {
    excerpt = `${excerpt.slice(0, 220).replace(/\s+\S*$/, '')}…`;
  }

  return { html: String(html), excerpt, heading, missingImages };
}

// ---------- Saving a chapter ----------

const MAX_MARKDOWN_LENGTH = 500_000;

export interface ChapterSaveResult {
  slug?: string;
  error?: string;
  missingImages: string[];
}

// The title is the text's first "# Heading" line
function checkTitle(rendered: Rendered): string | null {
  if (!rendered.heading) {
    return 'Start the chapter with its title on the first line, after a # and a space. For example: # The Chart Types';
  }
  if (rendered.heading.length > 160) {
    return 'Keep the title under 160 characters.';
  }
  return null;
}

// Adds a new chapter as a draft at the end of the module
export async function createChapter(moduleId: number, markdown: string, userId: string): Promise<ChapterSaveResult> {
  if (markdown.length > MAX_MARKDOWN_LENGTH) {
    return { error: 'This chapter is too long. Split it into two chapters.', missingImages: [] };
  }
  const rendered = await renderMarkdown(markdown);
  const titleError = checkTitle(rendered);
  if (titleError) {
    return { error: titleError, missingImages: [] };
  }
  const slug = slugify(rendered.heading);
  if (!slug) {
    return { error: 'Use some letters or numbers in the title.', missingImages: [] };
  }
  if (TAKEN_CHAPTER_SLUGS.includes(slug)) {
    return { error: 'That title is used by the site itself. Try a different one.', missingImages: [] };
  }
  const [existing] = await db.query<RowDataPacket[]>('SELECT id FROM learn_chapters WHERE module_id = ? AND slug = ?', [moduleId, slug]);
  if (existing.length > 0) {
    return { error: 'This module already has a chapter with this title.', missingImages: [] };
  }

  const [result] = await db.query<ResultSetHeader>(
    `INSERT INTO learn_chapters (module_id, slug, title, body_md, body_html, excerpt, position, created_by)
     SELECT ?, ?, ?, ?, ?, ?, COALESCE(MAX(position), 0) + 1, ? FROM learn_chapters WHERE module_id = ?`,
    [moduleId, slug, rendered.heading, markdown, rendered.html, rendered.excerpt, userId, moduleId],
  );
  await tidyImages(result.insertId, rendered.html);
  return { slug, missingImages: rendered.missingImages };
}

// Saves new text for a chapter. Its address stays the same even if the title changes, so links keep working.
export async function updateChapter(chapter: Chapter, markdown: string): Promise<ChapterSaveResult> {
  if (markdown.length > MAX_MARKDOWN_LENGTH) {
    return { error: 'This chapter is too long. Split it into two chapters.', missingImages: [] };
  }
  const rendered = await renderMarkdown(markdown);
  const titleError = checkTitle(rendered);
  if (titleError) {
    return { error: titleError, missingImages: [] };
  }

  await db.query('UPDATE learn_chapters SET title = ?, body_md = ?, body_html = ?, excerpt = ? WHERE id = ?', [
    rendered.heading,
    markdown,
    rendered.html,
    rendered.excerpt,
    chapter.id,
  ]);
  await tidyImages(chapter.id, rendered.html);
  return { slug: chapter.slug, missingImages: rendered.missingImages };
}

// After a chapter is saved: links the pasted images it uses to it, removes the ones it no longer uses,
// and clears out pasted images that never made it into any chapter
async function tidyImages(chapterId: number, html: string) {
  const used = [...new Set([...html.matchAll(IMAGE_ADDRESS)].map((match) => match[1]))];

  if (used.length > 0) {
    await db.query('UPDATE chapter_images SET chapter_id = ? WHERE id IN (?) AND chapter_id IS NULL', [chapterId, used]);
    await db.query('DELETE FROM chapter_images WHERE chapter_id = ? AND id NOT IN (?)', [chapterId, used]);
  } else {
    await db.query('DELETE FROM chapter_images WHERE chapter_id = ?', [chapterId]);
  }

  // A day gives writers time to finish a chapter they pasted images into
  await db.query('DELETE FROM chapter_images WHERE chapter_id IS NULL AND created_at < NOW() - INTERVAL 1 DAY');
}
