import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from './db';
import { env } from './env';

export type UploadKind = 'photo' | 'government_id';

// What each kind of upload may be
const RULES: Record<UploadKind, { types: string[]; maxBytes: number; typesText: string }> = {
  photo: { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 3 * 1024 * 1024, typesText: 'a JPG, PNG or WebP image under 3 MB' },
  government_id: {
    types: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    maxBytes: 5 * 1024 * 1024,
    typesText: 'a JPG, PNG, WebP or PDF under 5 MB',
  },
};

// Works out the real file type from its first bytes, since the name and the browser's label can lie
function detectType(bytes: Buffer): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP') {
    return 'image/webp';
  }
  if (bytes.subarray(0, 5).toString('latin1') === '%PDF-') {
    return 'application/pdf';
  }
  return null;
}

export interface CheckedFile {
  mime: string;
  bytes: Buffer;
}

// Checks a file from a form. Returns the file, or an error message to show.
export async function checkFile(value: FormDataEntryValue | null, kind: UploadKind): Promise<CheckedFile | string> {
  const rule = RULES[kind];
  if (!(value instanceof File) || value.size === 0) {
    return 'Choose a file.';
  }
  if (value.size > rule.maxBytes) {
    return `This file is too big. Upload ${rule.typesText}.`;
  }
  const bytes = Buffer.from(await value.arrayBuffer());
  const mime = detectType(bytes);
  if (!mime || !rule.types.includes(mime)) {
    return `This file type isn't allowed. Upload ${rule.typesText}.`;
  }
  return { mime, bytes };
}

// Files are encrypted with a key made from the site's secret, so a leaked database alone doesn't expose IDs.
// Note: changing BETTER_AUTH_SECRET makes existing uploads unreadable.
function encryptionKey(): Buffer {
  return Buffer.from(hkdfSync('sha256', env('BETTER_AUTH_SECRET'), '', 'marketsverse-uploads', 32));
}

// Stored as: 12-byte nonce, 16-byte check tag, then the encrypted file
function encrypt(plain: Buffer): Buffer {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), nonce);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]);
}

function decrypt(stored: Buffer): Buffer {
  const nonce = stored.subarray(0, 12);
  const tag = stored.subarray(12, 28);
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), nonce);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(stored.subarray(28)), decipher.final()]);
}

export async function saveUpload(userId: string, kind: UploadKind, file: CheckedFile): Promise<number> {
  const [result] = await db.query<ResultSetHeader>('INSERT INTO uploads (user_id, kind, mime, size, data) VALUES (?, ?, ?, ?, ?)', [
    userId,
    kind,
    file.mime,
    file.bytes.length,
    encrypt(file.bytes),
  ]);
  return result.insertId;
}

export async function deleteUploads(ids: number[]) {
  if (ids.length === 0) {
    return;
  }
  await db.query('DELETE FROM uploads WHERE id IN (?)', [ids]);
}

export interface Upload {
  userId: string;
  kind: UploadKind;
  mime: string;
  data: Buffer;
}

export async function getUpload(id: number): Promise<Upload | null> {
  const [rows] = await db.query<RowDataPacket[]>('SELECT user_id, kind, mime, data FROM uploads WHERE id = ?', [id]);
  if (rows.length === 0) {
    return null;
  }
  const row = rows[0];
  return { userId: row.user_id, kind: row.kind, mime: row.mime, data: decrypt(row.data) };
}
