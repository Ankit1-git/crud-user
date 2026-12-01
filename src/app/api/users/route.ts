import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, listUsers, pool, USER_SELECT_COLUMNS } from "@/lib/db";
import type { UserRecord } from "@/lib/types";
import {
  deleteUploadedImage,
  saveUploadedImage,
  UploadValidationError,
} from "@/lib/uploads";
import { mapDatabaseError, validateUserFormData } from "@/lib/validation";

/**
 * GET /api/users?q=...
 * List all users ordered newest-first, optionally filtered by name or email.
 */
export async function GET(request: NextRequest) {
  try {
    const search = request.nextUrl.searchParams.get("q") ?? undefined;
    const users = await listUsers(search);
    return NextResponse.json({ users });
  } catch (err) {
    console.error("GET /api/users error:", err);
    return NextResponse.json(
      { error: "Failed to load users from PostgreSQL." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/users
 * Create a user with multipart/form-data (name, email, age, optional image).
 */
export async function POST(request: NextRequest) {
  let savedImageKey: string | null = null;

  try {
    await ensureSchema();
    const formData = await request.formData();
    const validated = validateUserFormData(formData);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const imageEntry = formData.get("image");
    let imageUrl: string | null = null;

    if (imageEntry instanceof File && (imageEntry.size > 0 || imageEntry.name !== "")) {
      const saved = await saveUploadedImage(imageEntry);
      savedImageKey = saved.imageKey;
      imageUrl = saved.imageUrl;
    }

    const { name, email, age } = validated.data;
    const result = await pool.query<UserRecord>(
      `INSERT INTO users (name, email, age, image_key, image_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${USER_SELECT_COLUMNS}`,
      [name, email, age, savedImageKey, imageUrl]
    );

    return NextResponse.json({ user: result.rows[0] }, { status: 201 });
  } catch (err) {
    if (savedImageKey) {
      await deleteUploadedImage(savedImageKey).catch(() => {});
    }

    if (err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }

    console.error("POST /api/users error:", err);
    const mapped = mapDatabaseError(err);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}
