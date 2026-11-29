import { FORUM_CATEGORIES } from "../data/forumData";
import { ForumCategory, ForumThread, ForumReply } from "../types";
import { ensureSchema, getPool } from "./db";

export async function getForumCategories(): Promise<ForumCategory[]> {
  return FORUM_CATEGORIES;
}

function mapRowToThread(row: Record<string, unknown>): ForumThread {
  return {
    id: String(row.id),
    slug: String(row.slug || row.id),
    title: String(row.title || ""),
    category: (row.category as ForumThread["category"]) || "Community Lounge",
    isPinned: Boolean(row.is_pinned),
    upvotes: Number(row.upvotes || 0),
    views: Number(row.views || 0),
    repliesCount: Number(row.replies_count || 0),
    createdAt: String(row.created_at || ""),
    lastActivity: String(row.last_activity || "Just now"),
    author: (row.author as ForumThread["author"]) || { name: "Community Member" },
    content: String(row.content || ""),
    reactions: (row.reactions as ForumThread["reactions"]) || {
      hype: 0,
      playedIt: 0,
      rip: 0,
      insightful: 0,
    },
    replies: Array.isArray(row.replies) ? (row.replies as ForumReply[]) : [],
  };
}

export async function getForumThreads(): Promise<ForumThread[]> {
  await ensureSchema();
  const pool = getPool();
  const res = await pool.query(
    "SELECT * FROM forum_threads ORDER BY sort_order ASC, id ASC"
  );
  return res.rows.map((row) => mapRowToThread(row));
}

export async function saveForumThreads(threads: ForumThread[]): Promise<void> {
  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM forum_threads");
    for (let i = 0; i < threads.length; i++) {
      const t = threads[i];
      await client.query(
        `INSERT INTO forum_threads (
          id, sort_order, slug, title, category, is_pinned, upvotes, views,
          replies_count, created_at, last_activity, author, content, reactions, replies
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14::jsonb,$15::jsonb)`,
        [
          t.id,
          i,
          t.slug || t.id,
          t.title,
          t.category || "Community Lounge",
          Boolean(t.isPinned),
          Number(t.upvotes || 0),
          Number(t.views || 0),
          Number(t.repliesCount ?? (Array.isArray(t.replies) ? t.replies.length : 0)),
          t.createdAt || new Date().toISOString(),
          t.lastActivity || "Just now",
          JSON.stringify(t.author || { name: "Community Member" }),
          t.content || "",
          JSON.stringify(t.reactions || { hype: 0, playedIt: 0, rip: 0, insightful: 0 }),
          JSON.stringify(t.replies || []),
        ]
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getForumThreadBySlug(
  slug: string
): Promise<ForumThread | null> {
  const threads = await getForumThreads();
  const thread = threads.find((t) => t.slug === slug || t.id === slug);
  return thread || null;
}

export async function createForumThread(newThread: ForumThread): Promise<ForumThread> {
  const threads = await getForumThreads();
  const updated = [newThread, ...threads];
  await saveForumThreads(updated);
  return newThread;
}

export async function addReplyToThread(
  slug: string,
  reply: ForumReply
): Promise<{ thread: ForumThread; reply: ForumReply }> {
  const threads = await getForumThreads();
  const idx = threads.findIndex((t) => t.slug === slug || t.id === slug);

  if (idx === -1) {
    throw new Error(`Thread not found: ${slug}`);
  }

  const thread = threads[idx];
  const replies = thread.replies ? [...thread.replies, reply] : [reply];

  const updatedThread: ForumThread = {
    ...thread,
    replies,
    repliesCount: replies.length,
    lastActivity: "Just now",
  };

  threads[idx] = updatedThread;
  await saveForumThreads(threads);

  return { thread: updatedThread, reply };
}

export async function toggleThreadReaction(
  slug: string,
  type: "hype" | "playedIt" | "rip" | "insightful",
  increment: boolean
): Promise<ForumThread> {
  const threads = await getForumThreads();
  const idx = threads.findIndex((t) => t.slug === slug || t.id === slug);

  if (idx === -1) {
    throw new Error(`Thread not found: ${slug}`);
  }

  const thread = threads[idx];
  const reactions = thread.reactions || { hype: 0, playedIt: 0, rip: 0, insightful: 0 };
  const currentVal = reactions[type] || 0;
  const newVal = increment ? currentVal + 1 : Math.max(0, currentVal - 1);

  const updatedThread: ForumThread = {
    ...thread,
    reactions: {
      ...reactions,
      [type]: newVal,
    },
  };

  threads[idx] = updatedThread;
  await saveForumThreads(threads);
  return updatedThread;
}

export async function toggleThreadUpvote(
  slug: string,
  increment: boolean
): Promise<ForumThread> {
  const threads = await getForumThreads();
  const idx = threads.findIndex((t) => t.slug === slug || t.id === slug);

  if (idx === -1) {
    throw new Error(`Thread not found: ${slug}`);
  }

  const thread = threads[idx];
  const updatedThread: ForumThread = {
    ...thread,
    upvotes: increment ? thread.upvotes + 1 : Math.max(0, thread.upvotes - 1),
  };

  threads[idx] = updatedThread;
  await saveForumThreads(threads);
  return updatedThread;
}
