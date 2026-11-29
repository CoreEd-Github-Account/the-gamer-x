import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { listImageKitFiles } from "@/lib/imagekit";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasDbUrl = Boolean(
    process.env.SUPABSE_DATABASE_URL ||
      process.env.SUPABASE_DATABASE_URL ||
      process.env.DATABASE_URL
  );
  const hasIkPublic = Boolean(
    process.env.IMAGEKIT_PULIC_KEY || process.env.IMAGEKIT_PUBLIC_KEY
  );
  const hasIkPrivate = Boolean(process.env.IMAGEKIT_PRIVATE_KEY);

  let dbOk = false;
  let dbError: string | null = null;
  let storyCount = 0;

  if (hasDbUrl) {
    try {
      const pool = getPool();
      const res = await pool.query("SELECT COUNT(*)::int AS cnt FROM stories");
      dbOk = true;
      storyCount = res.rows[0]?.cnt ?? 0;
    } catch (err) {
      dbError = err instanceof Error ? err.message : String(err);
    }
  } else {
    dbError = "SUPABSE_DATABASE_URL is not set in environment";
  }

  let imagekitOk = false;
  let imagekitError: string | null = null;
  let mediaCount = 0;

  if (hasIkPrivate) {
    try {
      const files = await listImageKitFiles({ path: "/thegamerx", limit: 5 });
      imagekitOk = true;
      mediaCount = files.length;
    } catch (err) {
      imagekitError = err instanceof Error ? err.message : String(err);
    }
  } else {
    imagekitError = "IMAGEKIT_PRIVATE_KEY is not set in environment";
  }

  return NextResponse.json({
    env: {
      SUPABSE_DATABASE_URL: hasDbUrl,
      IMAGEKIT_PULIC_KEY: hasIkPublic,
      IMAGEKIT_PRIVATE_KEY: hasIkPrivate,
    },
    db: { ok: dbOk, storyCount, error: dbError },
    imagekit: { ok: imagekitOk, sampleCount: mediaCount, error: imagekitError },
  });
}
