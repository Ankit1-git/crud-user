import { NextRequest, NextResponse } from "next/server";
import { readUploadedImage } from "@/lib/uploads";

type RouteParams = { params: Promise<{ key: string }> };

/**
 * GET /api/uploads/[key]
 * Serve an uploaded user profile image from disk.
 */
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { key } = await params;
    const file = await readUploadedImage(key);

    if (!file) {
      return NextResponse.json({ error: "Image not found." }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(file.data), {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "Content-Length": String(file.data.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("GET /api/uploads/[key] error:", err);
    return NextResponse.json(
      { error: "Failed to read uploaded image." },
      { status: 500 }
    );
  }
}
