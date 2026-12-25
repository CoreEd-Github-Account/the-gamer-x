import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/betterAuth";
import { ensureSchema, getPool } from "@/lib/db";

type RouteContext = { params: Promise<{ slug: string }> };

async function getReactionState(slug: string, userId: string | null) {
  await ensureSchema();
  const pool = getPool();

  const storyRes = await pool.query(
    "SELECT likes, dislikes FROM stories WHERE slug = $1 OR id = $1 LIMIT 1",
    [slug]
  );

  let likes = 0;
  let dislikes = 0;

  if (storyRes.rows.length > 0) {
    likes = Number(storyRes.rows[0].likes || 0);
    dislikes = Number(storyRes.rows[0].dislikes || 0);
  } else {
    const aggRes = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE vote = 1)::int AS likes,
         COUNT(*) FILTER (WHERE vote = -1)::int AS dislikes
       FROM story_votes
       WHERE story_slug = $1`,
      [slug]
    );
    likes = Number(aggRes.rows[0]?.likes || 0);
    dislikes = Number(aggRes.rows[0]?.dislikes || 0);
  }

  let userVote: "like" | "dislike" | null = null;
  if (userId) {
    const voteRes = await pool.query(
      "SELECT vote FROM story_votes WHERE story_slug = $1 AND user_id = $2 LIMIT 1",
      [slug, userId]
    );
    if (voteRes.rows.length > 0) {
      userVote = Number(voteRes.rows[0].vote) === 1 ? "like" : "dislike";
    }
  }

  return { likes, dislikes, userVote };
}

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const normalizedSlug = slug.toLowerCase().trim();
    if (!normalizedSlug) {
      return NextResponse.json({ error: "Invalid story slug." }, { status: 400 });
    }

    const session = await auth.api.getSession({ headers: await headers() });
    const state = await getReactionState(normalizedSlug, session?.user?.id ?? null);

    return NextResponse.json(state);
  } catch (err) {
    console.error("GET /api/stories/[slug]/reaction error:", err);
    return NextResponse.json(
      { error: "Failed to load story reactions." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Please log in to like or dislike this story." },
        { status: 401 }
      );
    }

    const { slug } = await context.params;
    const normalizedSlug = slug.toLowerCase().trim();
    if (!normalizedSlug) {
      return NextResponse.json({ error: "Invalid story slug." }, { status: 400 });
    }

    const body = (await req.json().catch(() => ({}))) as { action?: string };
    if (body.action !== "like" && body.action !== "dislike") {
      return NextResponse.json(
        { error: "Invalid action. Expected 'like' or 'dislike'." },
        { status: 400 }
      );
    }

    const desiredVote = body.action === "like" ? 1 : -1;
    const userId = session.user.id;

    await ensureSchema();
    const pool = getPool();
    const client = await pool.connect();

    let userVote: "like" | "dislike" | null = null;
    let likes = 0;
    let dislikes = 0;

    try {
      await client.query("BEGIN");

      const existing = await client.query(
        "SELECT vote FROM story_votes WHERE story_slug = $1 AND user_id = $2",
        [normalizedSlug, userId]
      );

      if (existing.rows.length > 0 && Number(existing.rows[0].vote) === desiredVote) {
        // Toggle off existing vote
        await client.query(
          "DELETE FROM story_votes WHERE story_slug = $1 AND user_id = $2",
          [normalizedSlug, userId]
        );
        userVote = null;
      } else {
        // Insert or switch vote
        await client.query(
          `INSERT INTO story_votes (story_slug, user_id, vote, updated_at)
           VALUES ($1, $2, $3, NOW())
           ON CONFLICT (story_slug, user_id)
           DO UPDATE SET vote = EXCLUDED.vote, updated_at = NOW()`,
          [normalizedSlug, userId, desiredVote]
        );
        userVote = desiredVote === 1 ? "like" : "dislike";
      }

      const aggRes = await client.query(
        `SELECT
           COUNT(*) FILTER (WHERE vote = 1)::int AS likes,
           COUNT(*) FILTER (WHERE vote = -1)::int AS dislikes
         FROM story_votes
         WHERE story_slug = $1`,
        [normalizedSlug]
      );

      likes = Number(aggRes.rows[0]?.likes || 0);
      dislikes = Number(aggRes.rows[0]?.dislikes || 0);

      await client.query(
        `UPDATE stories
         SET likes = $1, dislikes = $2, updated_at = NOW()
         WHERE slug = $3 OR id = $3`,
        [likes, dislikes, normalizedSlug]
      );

      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }

    return NextResponse.json({ likes, dislikes, userVote });
  } catch (err) {
    console.error("POST /api/stories/[slug]/reaction error:", err);
    return NextResponse.json(
      { error: "Failed to save reaction." },
      { status: 500 }
    );
  }
}
