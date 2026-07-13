import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const ALLOWED_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
]);

const EXT_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx":
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_FILES = 10;

export function getUploadRoot() {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR || "uploads");
}

/** Ensure a resolved path stays under the upload root. */
export function resolveUploadPath(storagePath: string): string | null {
  const root = getUploadRoot();
  const resolved = path.resolve(root, storagePath);
  const relative = path.relative(root, resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    return null;
  }
  return resolved;
}

export function safeContentDisposition(fileName: string): string {
  const ascii = fileName
    .replace(/[^\x20-\x7E]/g, "_")
    .replace(/["\\;\r\n]/g, "_")
    .slice(0, 180);
  const encoded = encodeURIComponent(fileName).replace(/['()]/g, (c) =>
    `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `attachment; filename="${ascii || "download"}"; filename*=UTF-8''${encoded}`;
}

function fileExtension(name: string): string | null {
  const lower = name.toLowerCase();
  const ext = Object.keys(EXT_MIME).find((e) => lower.endsWith(e));
  return ext ?? null;
}

export function assertFileCount(count: number) {
  if (count > MAX_FILES) {
    throw new Error(`At most ${MAX_FILES} files can be uploaded at once`);
  }
}

export async function saveUploadedFile(file: File) {
  if (file.size <= 0) {
    throw new Error(`File "${file.name}" is empty`);
  }
  if (file.size > MAX_BYTES) {
    throw new Error(`File "${file.name}" exceeds 5 MB limit`);
  }

  const ext = fileExtension(file.name);
  if (!ext) {
    throw new Error(
      `File type not allowed: ${file.name}. Use PDF, Word, Excel, or common images.`
    );
  }

  if (file.type && !ALLOWED_MIME.has(file.type)) {
    throw new Error(`File type not allowed: ${file.name} (${file.type})`);
  }

  const mimeType =
    file.type && ALLOWED_MIME.has(file.type) ? file.type : EXT_MIME[ext];

  const root = getUploadRoot();
  await mkdir(root, { recursive: true });
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const stored = `${Date.now()}-${randomUUID().slice(0, 8)}-${safeName}`;
  const fullPath = path.join(root, stored);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(fullPath, buffer);

  return {
    fileName: file.name.slice(0, 200),
    mimeType,
    size: file.size,
    storagePath: stored,
  };
}
