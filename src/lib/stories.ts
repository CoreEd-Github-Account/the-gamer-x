import { Story } from "../types";
import { ensureSchema, getPool } from "./db";
import { slugify } from "./hero";

function mapRowToStory(row: Record<string, unknown>): Story {
  const slug = String(row.slug || row.id || "");
  return {
    id: String(row.id),
    slug,
    title: String(row.title || "Untitled Story"),
    category: String(row.category || "News"),
    date: String(row.date || ""),
    readTime: String(row.read_time || "3 min read"),
    imageUrl: String(row.image_url || ""),
    description: String(row.description || ""),
    isMain: Boolean(row.is_main),
    isActive: row.is_active !== false,
    isHero: Boolean(row.is_hero),
    heroNumber: row.hero_number ? String(row.hero_number) : undefined,
    heroBadge: row.hero_badge ? String(row.hero_badge) : undefined,
    heroCtaText: row.hero_cta_text ? String(row.hero_cta_text) : undefined,
    heroImageUrl: row.hero_image_url ? String(row.hero_image_url) : undefined,
    heroDescription: row.hero_description ? String(row.hero_description) : undefined,
    href: `/stories/${slug}`,
    content: String(row.content || ""),
    likes: Number(row.likes || 0),
    dislikes: Number(row.dislikes || 0),
  };
}

export async function getStories(options?: { activeOnly?: boolean }): Promise<Story[]> {
  await ensureSchema();
  const pool = getPool();
  const query = options?.activeOnly
    ? "SELECT * FROM stories WHERE is_active = true ORDER BY sort_order ASC, id ASC"
    : "SELECT * FROM stories ORDER BY sort_order ASC, id ASC";

  const res = await pool.query(query);
  return res.rows.map((row) => mapRowToStory(row));
}

export async function saveStories(stories: Story[]): Promise<Story[]> {
  if (!Array.isArray(stories) || stories.length === 0) {
    throw new Error("Stories must be a non-empty array");
  }

  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();

  const hasMain = stories.some((s) => s.isMain);
  let heroCounter = 1;

  const formatted: Story[] = stories.map((story, index) => {
    const slug = story.slug || slugify(story.title) || `story-${index + 1}`;
    const isMain = hasMain ? Boolean(story.isMain) : index === 0;
    const isHero = Boolean(story.isHero);
    const heroNumber = isHero
      ? story.heroNumber || String(heroCounter++).padStart(2, "0")
      : undefined;

    return {
      id: story.id || slug,
      slug,
      title: story.title || "Untitled Story",
      category: story.category || "News",
      date: story.date || "May 2026",
      readTime: story.readTime || "3 min read",
      imageUrl: story.imageUrl || "/images/stories/witcher-4.jpg",
      description: story.description || "",
      isMain,
      isActive: story.isActive !== false,
      isHero,
      heroNumber,
      heroBadge: isHero ? story.heroBadge || "FEATURED STORY" : undefined,
      heroCtaText: isHero ? story.heroCtaText || "READ FULL STORY" : undefined,
      heroImageUrl: isHero
        ? story.heroImageUrl || story.imageUrl || "/images/hero/gta6-trailer.jpg"
        : undefined,
      heroDescription: isHero ? story.heroDescription || story.description || "" : undefined,
      href: `/stories/${slug}`,
      content:
        story.content ||
        `<h2>${story.title || "Untitled Story"}</h2>\n<p>Write your complete article in HTML here.</p>`,
    };
  });

  try {
    await client.query("BEGIN");
    const existingRes = await client.query("SELECT id, likes, dislikes FROM stories");
    const countsById = new Map<string, { likes: number; dislikes: number }>();
    for (const row of existingRes.rows) {
      countsById.set(String(row.id), {
        likes: Number(row.likes || 0),
        dislikes: Number(row.dislikes || 0),
      });
    }
    await client.query("DELETE FROM stories");
    for (let i = 0; i < formatted.length; i++) {
      const s = formatted[i];
      const counts = countsById.get(s.id) || { likes: s.likes || 0, dislikes: s.dislikes || 0 };
      await client.query(
        `INSERT INTO stories (
          id, sort_order, slug, title, category, date, read_time, image_url,
          description, is_main, is_active, is_hero, hero_number, hero_badge,
          hero_cta_text, hero_image_url, hero_description, href, content, likes, dislikes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
        [
          s.id,
          i,
          s.slug,
          s.title,
          s.category,
          s.date,
          s.readTime,
          s.imageUrl,
          s.description || "",
          Boolean(s.isMain),
          s.isActive !== false,
          Boolean(s.isHero),
          s.heroNumber || null,
          s.heroBadge || null,
          s.heroCtaText || null,
          s.heroImageUrl || null,
          s.heroDescription || null,
          s.href || `/stories/${s.slug}`,
          s.content || "",
          counts.likes,
          counts.dislikes,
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

  return formatted;
}

export async function getStoryBySlug(slug: string): Promise<Story | null> {
  const stories = await getStories({ activeOnly: true });
  const normalized = slug.toLowerCase().trim();

  const found = stories.find(
    (s) =>
      (s.slug && s.slug.toLowerCase() === normalized) ||
      (s.id && s.id.toLowerCase() === normalized) ||
      s.href?.endsWith(`/${normalized}`)
  );

  return found || null;
}

export async function getAllStorySlugs(): Promise<string[]> {
  const stories = await getStories({ activeOnly: true });
  return stories.map((s) => s.slug || s.id).filter(Boolean) as string[];
}
