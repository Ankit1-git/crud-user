import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, pool, USER_SELECT_COLUMNS } from "@/lib/db";
import type { UserRecord } from "@/lib/types";
import {
  deleteUploadedImage,
  saveUploadedImage,
  UploadValidationError,
} from "@/lib/uploads";
import {
  mapDatabaseError,
  parseUserId,
  validateUserFormData,
} from "@/lib/validation";

type RouteParams = { params: Promise<{ id: string }> };

/**
 * GET /api/users/[id]
 * Fetch a single user by numeric id.
 */
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    await ensureSchema();
    const { id: rawId } = await params;
    const id = parseUserId(rawId);
    if (!id) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    const result = await pool.query<UserRecord>(
      `SELECT ${USER_SELECT_COLUMNS} FROM users WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({ user: result.rows[0] });
  } catch (err) {
    console.error("GET /api/users/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to fetch user." },
      { status: 500 }
    );
  }
}

async function handleUpdate(request: NextRequest, { params }: RouteParams) {
  let newlySavedKey: string | null = null;

  try {
    await ensureSchema();
    const { id: rawId } = await params;
    const id = parseUserId(rawId);
    if (!id) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    const existingResult = await pool.query<UserRecord>(
      `SELECT ${USER_SELECT_COLUMNS} FROM users WHERE id = $1`,
      [id]
    );
    if (existingResult.rows.length === 0) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    const existingUser = existingResult.rows[0];

    const formData = await request.formData();
    const validated = validateUserFormData(formData);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const removeImage = formData.get("removeImage") === "true";
    const imageEntry = formData.get("image");
    const hasNewImage =
      imageEntry instanceof File && (imageEntry.size > 0 || imageEntry.name !== "");

    let nextImageKey = existingUser.image_key;
    let nextImageUrl = existingUser.image_url;

    if (hasNewImage) {
      const saved = await saveUploadedImage(imageEntry);
      newlySavedKey = saved.imageKey;
      nextImageKey = saved.imageKey;
      nextImageUrl = saved.imageUrl;
    } else if (removeImage) {
      nextImageKey = null;
      nextImageUrl = null;
    }

    const { name, email, age } = validated.data;
    const updateResult = await pool.query<UserRecord>(
      `UPDATE users
       SET name = $1,
           email = $2,
           age = $3,
           image_key = $4,
           image_url = $5,
           updated_at = NOW()
       WHERE id = $6
       RETURNING ${USER_SELECT_COLUMNS}`,
      [name, email, age, nextImageKey, nextImageUrl, id]
    );

    // Clean up old file only after DB update succeeds.
    if (
      existingUser.image_key &&
      (hasNewImage || removeImage) &&
      existingUser.image_key !== nextImageKey
    ) {
      await deleteUploadedImage(existingUser.image_key).catch(() => {});
    }

    return NextResponse.json({ user: updateResult.rows[0] });
  } catch (err) {
    if (newlySavedKey) {
      await deleteUploadedImage(newlySavedKey).catch(() => {});
    }

    if (err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }

    console.error("PUT /api/users/[id] error:", err);
    const mapped = mapDatabaseError(err);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}

export async function PUT(request: NextRequest, context: RouteParams) {
  return handleUpdate(request, context);
}

export async function PATCH(request: NextRequest, context: RouteParams) {
  return handleUpdate(request, context);
}

/**
 * DELETE /api/users/[id]
 * Delete a user record and remove any stored avatar image.
 */
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    await ensureSchema();
    const { id: rawId } = await params;
    const id = parseUserId(rawId);
    if (!id) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    const result = await pool.query<{ id: number; image_key: string | null }>(
      `DELETE FROM users WHERE id = $1 RETURNING id, image_key`,
      [id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const deleted = result.rows[0];
    if (deleted.image_key) {
      await deleteUploadedImage(deleted.image_key).catch(() => {});
    }

    return NextResponse.json({ deleted: true, id: deleted.id });
  } catch (err) {
    console.error("DELETE /api/users/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete user." },
      { status: 500 }
    );
  }
}
