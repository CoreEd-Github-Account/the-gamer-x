import { FORUM_CATEGORIES } from "../data/forumData";
import { ForumCategory, ForumThread, ForumReply, ForumTopic } from "../types";
import { ensureSchema, getPool } from "./db";
import { getStoryBySlug } from "./stories";
import { getGameBySlug } from "./games";
import { getAnalysisBySlug } from "./industry";
import { getHardwareBySlug } from "./hardware";

export interface SourcePostMeta {
  type: "story" | "game" | "analysis" | "hardware";
  label: string;
  title: string;
  href: string;
  imageUrl?: string;
}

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
    likes: Number(row.likes || 0),
    dislikes: Number(row.dislikes || 0),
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
    topics: Array.isArray(row.topics) ? (row.topics as ForumTopic[]) : [],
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
          replies_count, created_at, last_activity, author, content, reactions, replies,
          likes, dislikes, topics
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14::jsonb,$15::jsonb,$16,$17,$18::jsonb)`,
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
          Number(t.likes || 0),
          Number(t.dislikes || 0),
          JSON.stringify(t.topics || []),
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
  await ensureSchema();
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO forum_threads (
      id, sort_order, slug, title, category, is_pinned, upvotes, views,
      replies_count, created_at, last_activity, author, content, reactions, replies,
      likes, dislikes, topics
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14::jsonb,$15::jsonb,$16,$17,$18::jsonb)
    ON CONFLICT (id) DO NOTHING
    RETURNING *`,
    [
      newThread.id,
      0,
      newThread.slug || newThread.id,
      newThread.title,
      newThread.category || "Community Lounge",
      Boolean(newThread.isPinned),
      Number(newThread.upvotes || 0),
      Number(newThread.views || 0),
      Number(
        newThread.repliesCount ??
          (Array.isArray(newThread.replies) ? newThread.replies.length : 0)
      ),
      newThread.createdAt || new Date().toISOString(),
      newThread.lastActivity || "Just now",
      JSON.stringify(newThread.author || { name: "Community Member" }),
      newThread.content || "",
      JSON.stringify(
        newThread.reactions || { hype: 0, playedIt: 0, rip: 0, insightful: 0 }
      ),
      JSON.stringify(newThread.replies || []),
      Number(newThread.likes || 0),
      Number(newThread.dislikes || 0),
      JSON.stringify(newThread.topics || []),
    ]
  );

  if (res.rows[0]) {
    return mapRowToThread(res.rows[0]);
  }

  const existing = await getForumThreadBySlug(newThread.slug || newThread.id);
  return existing || newThread;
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

export async function resolveSourcePostBySlug(
  slug: string
): Promise<{
  sourcePost: SourcePostMeta;
  forumCategory: ForumThread["category"];
  summary: string;
} | null> {
  const [story, game, article, hardware] = await Promise.all([
    getStoryBySlug(slug).catch(() => null),
    getGameBySlug(slug).catch(() => null),
    getAnalysisBySlug(slug).catch(() => null),
    getHardwareBySlug(slug).catch(() => null),
  ]);

  if (story) {
    const storySlug = story.slug || story.id;
    return {
      sourcePost: {
        type: "story",
        label: "Story",
        title: story.title,
        href: `/stories/${storySlug}`,
        imageUrl: story.imageUrl,
      },
      forumCategory: "News & Leaks",
      summary:
        story.description ||
        `Share your thoughts, reactions, and theories about **${story.title}**.`,
    };
  }

  if (game) {
    const gameSlug = game.slug || game.id;
    return {
      sourcePost: {
        type: "game",
        label: "Game Hub",
        title: game.title,
        href: `/games/${gameSlug}`,
        imageUrl: game.imageUrl,
      },
      forumCategory: "Game Hubs",
      summary:
        game.description ||
        `Discuss builds, strategies, lore, and updates for **${game.title}**.`,
    };
  }

  if (article) {
    const articleSlug = article.slug || article.id;
    return {
      sourcePost: {
        type: "analysis",
        label: "Industry Analysis",
        title: article.title,
        href: `/analysis/${articleSlug}`,
        imageUrl: article.imageUrl,
      },
      forumCategory: "Industry Debates",
      summary:
        article.description ||
        `What does **${article.title}** mean for developers and players? Join the debate below.`,
    };
  }

  if (hardware) {
    return {
      sourcePost: {
        type: "hardware",
        label: "Hardware & Tech",
        title: hardware.title,
        href: `/hardware/${hardware.slug}`,
        imageUrl: hardware.imageUrl,
      },
      forumCategory: "Hardware & Tech",
      summary:
        hardware.description ||
        `Share your benchmarks, impressions, and build plans for **${hardware.title}**.`,
    };
  }

  return null;
}

export async function ensureForumThreadForSlug(slug: string): Promise<{
  thread: ForumThread | null;
  sourcePost: SourcePostMeta | null;
}> {
  const [existing, resolved] = await Promise.all([
    getForumThreadBySlug(slug),
    resolveSourcePostBySlug(slug),
  ]);

  if (existing) {
    return {
      thread: existing,
      sourcePost: resolved?.sourcePost || null,
    };
  }

  if (!resolved) {
    return { thread: null, sourcePost: null };
  }

  const newThread: ForumThread = {
    id: `thread-${slug}`,
    slug,
    title: resolved.sourcePost.title,
    category: resolved.forumCategory,
    isPinned: false,
    upvotes: 1,
    views: 1,
    repliesCount: 0,
    createdAt: "Just now",
    lastActivity: "Just now",
    author: {
      name: "TheGamerX Editorial",
      badge: "Staff",
      badgeColor: "#2563eb",
      postCount: 1,
    },
    content: `${resolved.summary}\n\nWhat do you think? Drop your thoughts and reply to fellow gamers below.`,
    reactions: {
      hype: 0,
      playedIt: 0,
      rip: 0,
      insightful: 0,
    },
    replies: [],
  };

  const created = await createForumThread(newThread);
  return {
    thread: created,
    sourcePost: resolved.sourcePost,
  };
}

export async function createTopicOnThread(
  slug: string,
  topic: ForumTopic
): Promise<{ thread: ForumThread; topic: ForumTopic }> {
  const threads = await getForumThreads();
  const idx = threads.findIndex((t) => t.slug === slug || t.id === slug);

  if (idx === -1) {
    throw new Error(`Thread not found: ${slug}`);
  }

  const thread = threads[idx];
  const topics = Array.isArray(thread.topics) ? [topic, ...thread.topics] : [topic];

  const updatedThread: ForumThread = {
    ...thread,
    topics,
    lastActivity: "Just now",
  };

  threads[idx] = updatedThread;
  await saveForumThreads(threads);
  return { thread: updatedThread, topic };
}

export async function addCommentToTopic(
  slug: string,
  topicId: string,
  comment: ForumReply
): Promise<{ thread: ForumThread; topic: ForumTopic; comment: ForumReply }> {
  const threads = await getForumThreads();
  const idx = threads.findIndex((t) => t.slug === slug || t.id === slug);

  if (idx === -1) {
    throw new Error(`Thread not found: ${slug}`);
  }

  const thread = threads[idx];
  const topics = Array.isArray(thread.topics) ? [...thread.topics] : [];
  const topicIdx = topics.findIndex((tp) => tp.id === topicId);

  if (topicIdx === -1) {
    throw new Error(`Topic not found: ${topicId}`);
  }

  const targetTopic = topics[topicIdx];
  const updatedTopic: ForumTopic = {
    ...targetTopic,
    comments: [...(targetTopic.comments || []), comment],
  };

  topics[topicIdx] = updatedTopic;
  const updatedThread: ForumThread = {
    ...thread,
    topics,
    lastActivity: "Just now",
  };

  threads[idx] = updatedThread;
  await saveForumThreads(threads);
  return { thread: updatedThread, topic: updatedTopic, comment };
}

export async function applyForumVote(params: {
  slug: string;
  targetType: "thread" | "topic" | "topic-comment" | "reply";
  topicId?: string;
  commentId?: string;
  deltaLikes: number;
  deltaDislikes: number;
}): Promise<ForumThread> {
  const { slug, targetType, topicId, commentId, deltaLikes, deltaDislikes } = params;
  const threads = await getForumThreads();
  const idx = threads.findIndex((t) => t.slug === slug || t.id === slug);

  if (idx === -1) {
    throw new Error(`Thread not found: ${slug}`);
  }

  const thread = threads[idx];
  const clampAdd = (val: number | undefined, delta: number) =>
    Math.max(0, Number(val || 0) + delta);

  const updatedThread: ForumThread = { ...thread };

  if (targetType === "thread") {
    updatedThread.likes = clampAdd(thread.likes, deltaLikes);
    updatedThread.dislikes = clampAdd(thread.dislikes, deltaDislikes);
  } else if (targetType === "reply" && commentId) {
    updatedThread.replies = (thread.replies || []).map((r) =>
      r.id === commentId
        ? {
            ...r,
            likes: clampAdd(r.likes, deltaLikes),
            dislikes: clampAdd(r.dislikes, deltaDislikes),
          }
        : r
    );
  } else if (targetType === "topic" && topicId) {
    updatedThread.topics = (thread.topics || []).map((tp) =>
      tp.id === topicId
        ? {
            ...tp,
            likes: clampAdd(tp.likes, deltaLikes),
            dislikes: clampAdd(tp.dislikes, deltaDislikes),
          }
        : tp
    );
  } else if (targetType === "topic-comment" && topicId && commentId) {
    updatedThread.topics = (thread.topics || []).map((tp) =>
      tp.id === topicId
        ? {
            ...tp,
            comments: (tp.comments || []).map((c) =>
              c.id === commentId
                ? {
                    ...c,
                    likes: clampAdd(c.likes, deltaLikes),
                    dislikes: clampAdd(c.dislikes, deltaDislikes),
                  }
                : c
            ),
          }
        : tp
    );
  }

  threads[idx] = updatedThread;
  await saveForumThreads(threads);
  return updatedThread;
}
