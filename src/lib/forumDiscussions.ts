import { ForumReply, ForumTopic } from "../types";
import { ensureSchema, getPool } from "./db";

export interface ForumDiscussionRow {
  id: string;
  game_id: string | null;
  game_slug: string;
  topic_id: string | null;
  parent_id: string | null;
  user_id: string | null;
  author_name: string;
  title: string | null;
  tag: string;
  content: string;
  likes: number;
  dislikes: number;
  created_at: Date | string;
  updated_at: Date | string;
}

function formatTimestamp(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return "Just now";
  if (diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)}m ago`;
  if (diffMs < 86_400_000) return `${Math.floor(diffMs / 3_600_000)}h ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function mapRowToComment(row: ForumDiscussionRow): ForumReply {
  return {
    id: row.id,
    content: row.content,
    createdAt: formatTimestamp(row.created_at),
    upvotes: Number(row.likes || 0),
    likes: Number(row.likes || 0),
    dislikes: Number(row.dislikes || 0),
    author: {
      name: row.author_name || "GamerPlayer",
      badge: "Community Member",
      badgeColor: "#2563eb",
      postCount: 1,
    },
  };
}

function mapRowToTopic(
  row: ForumDiscussionRow,
  comments: ForumReply[]
): ForumTopic {
  return {
    id: row.id,
    title: row.title || "Untitled Topic",
    tag: row.tag || "Discussion",
    content: row.content,
    createdAt: formatTimestamp(row.created_at),
    likes: Number(row.likes || 0),
    dislikes: Number(row.dislikes || 0),
    comments,
    author: {
      name: row.author_name || "GamerPlayer",
      badge: "Community Member",
      badgeColor: "#2563eb",
      postCount: 1,
    },
  };
}

/**
 * Fetches all topics and nested comments for a game/post slug
 * directly from the `forum_discussions` PostgreSQL table.
 */
export async function getTopicsForGame(gameSlug: string): Promise<ForumTopic[]> {
  await ensureSchema();
  const pool = getPool();
  const res = await pool.query<ForumDiscussionRow>(
    `SELECT * FROM forum_discussions
     WHERE game_slug = $1
     ORDER BY created_at DESC`,
    [gameSlug]
  );

  const topicRows: ForumDiscussionRow[] = [];
  const commentsByTopic = new Map<string, ForumReply[]>();

  for (const row of res.rows) {
    if (!row.topic_id) {
      topicRows.push(row);
    } else {
      const list = commentsByTopic.get(row.topic_id) || [];
      list.push(mapRowToComment(row));
      commentsByTopic.set(row.topic_id, list);
    }
  }

  return topicRows.map((row) => {
    const comments = (commentsByTopic.get(row.id) || []).reverse();
    return mapRowToTopic(row, comments);
  });
}

/**
 * Inserts a new top-level topic into `forum_discussions`.
 * `userId` is unrestricted / nullable until auth is enforced.
 */
export async function createDiscussionTopic(input: {
  gameId?: string | null;
  gameSlug: string;
  userId?: string | null;
  authorName?: string;
  title: string;
  tag?: string;
  content: string;
}): Promise<ForumTopic> {
  await ensureSchema();
  const pool = getPool();
  const id = `topic-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const res = await pool.query<ForumDiscussionRow>(
    `INSERT INTO forum_discussions (
      id, game_id, game_slug, topic_id, parent_id, user_id,
      author_name, title, tag, content, likes, dislikes
    ) VALUES ($1, $2, $3, NULL, NULL, $4, $5, $6, $7, $8, 0, 0)
    RETURNING *`,
    [
      id,
      input.gameId || null,
      input.gameSlug,
      input.userId || null,
      input.authorName?.trim() || "GamerPlayer",
      input.title.trim(),
      input.tag?.trim() || "Discussion",
      input.content.trim(),
    ]
  );

  return mapRowToTopic(res.rows[0], []);
}

/**
 * Inserts a comment/reply belonging to a topic into `forum_discussions`.
 * `userId` is unrestricted / nullable until auth is enforced.
 */
export async function createDiscussionComment(input: {
  gameId?: string | null;
  gameSlug: string;
  topicId: string;
  parentId?: string | null;
  userId?: string | null;
  authorName?: string;
  content: string;
}): Promise<ForumReply> {
  await ensureSchema();
  const pool = getPool();

  // Verify the parent topic exists in forum_discussions
  const topicCheck = await pool.query<{ id: string }>(
    `SELECT id FROM forum_discussions WHERE id = $1 AND game_slug = $2 LIMIT 1`,
    [input.topicId, input.gameSlug]
  );
  if (topicCheck.rows.length === 0) {
    throw new Error(`Topic not found: ${input.topicId}`);
  }

  const id = `tc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const res = await pool.query<ForumDiscussionRow>(
    `INSERT INTO forum_discussions (
      id, game_id, game_slug, topic_id, parent_id, user_id,
      author_name, title, tag, content, likes, dislikes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, 'Comment', $8, 0, 0)
    RETURNING *`,
    [
      id,
      input.gameId || null,
      input.gameSlug,
      input.topicId,
      input.parentId || input.topicId,
      input.userId || null,
      input.authorName?.trim() || "GamerPlayer",
      input.content.trim(),
    ]
  );

  return mapRowToComment(res.rows[0]);
}

/**
 * Atomically updates likes/dislikes on a row in `forum_discussions`.
 */
export async function voteDiscussion(input: {
  id: string;
  deltaLikes: number;
  deltaDislikes: number;
}): Promise<{ id: string; likes: number; dislikes: number } | null> {
  await ensureSchema();
  const pool = getPool();
  const res = await pool.query<{ id: string; likes: number; dislikes: number }>(
    `UPDATE forum_discussions
     SET likes = GREATEST(0, likes + $1),
         dislikes = GREATEST(0, dislikes + $2),
         updated_at = NOW()
     WHERE id = $3
     RETURNING id, likes, dislikes`,
    [input.deltaLikes, input.deltaDislikes, input.id]
  );
  return res.rows[0] || null;
}
