import { randomUUID } from "crypto";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const SAFE_KEY_REGEX = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/;

export function getUploadsDir(): string {
  return path.join(process.cwd(), "uploads");
}

export class UploadValidationError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "UploadValidationError";
    this.status = status;
  }
}

/**
 * Validate and persist an uploaded image File to local disk under `uploads/`.
 */
export async function saveUploadedImage(
  file: File
): Promise<{ imageKey: string; imageUrl: string }> {
  const ext = MIME_TO_EXT[file.type.toLowerCase()];
  if (!ext) {
    throw new UploadValidationError(
      "Unsupported image format. Please upload a JPG, PNG, WebP, or GIF image."
    );
  }

  if (file.size <= 0) {
    throw new UploadValidationError("Uploaded image file is empty.");
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new UploadValidationError(
      "Image file is too large. Maximum allowed size is 5 MB."
    );
  }

  const uploadsDir = getUploadsDir();
  await mkdir(uploadsDir, { recursive: true });

  const imageKey = `${randomUUID()}.${ext}`;
  const destination = path.join(uploadsDir, imageKey);
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(destination, bytes);

  return {
    imageKey,
    imageUrl: `/api/uploads/${imageKey}`,
  };
}

/**
 * Read a previously uploaded image safely by key, returning null if missing or invalid.
 */
export async function readUploadedImage(
  key: string
): Promise<{ data: Buffer; contentType: string } | null> {
  if (!SAFE_KEY_REGEX.test(key)) {
    return null;
  }

  const uploadsDir = getUploadsDir();
  const target = path.resolve(uploadsDir, key);
  if (!target.startsWith(path.resolve(uploadsDir) + path.sep)) {
    return null;
  }

  const ext = path.extname(key).slice(1).toLowerCase();
  const contentType = EXT_TO_MIME[ext];
  if (!contentType) {
    return null;
  }

  try {
    const data = await readFile(target);
    return { data, contentType };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw err;
  }
}

/**
 * Delete a stored image by key, ignoring missing files.
 */
export async function deleteUploadedImage(key: string | null | undefined): Promise<void> {
  if (!key || !SAFE_KEY_REGEX.test(key)) {
    return;
  }

  const uploadsDir = getUploadsDir();
  const target = path.resolve(uploadsDir, key);
  if (!target.startsWith(path.resolve(uploadsDir) + path.sep)) {
    return;
  }

  try {
    await unlink(target);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      throw err;
    }
  }
}
