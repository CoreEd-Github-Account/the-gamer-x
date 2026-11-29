import { marked } from "marked";
import { TrendingGame } from "../types";
import { ensureSchema, getPool } from "./db";
import { slugify } from "./hero";

export async function renderMarkdownToHtml(content: string): Promise<string> {
  if (!content) return "";
  if (/<[a-z][\s\S]*>/i.test(content)) {
    return content;
  }
  return (await marked.parse(content, { gfm: true, breaks: true })) as string;
}

export function generateDefaultGameMarkdown(
  title: string,
  category?: string,
  description?: string
): string {
  return `<h2>${title}: Game Hub &amp; Overview</h2>
<p>Welcome to the dedicated <strong>${title}</strong> hub on TheGamerX.</p>
<p>${description || "Stay locked into our comprehensive hub for the latest developer updates, gameplay breakdowns, platform benchmarks, and seasonal coverage."}</p>
<h3>Key Features &amp; Overview</h3>
<ul>
  <li><strong>Genre &amp; Style:</strong> ${category || "Action / Adventure"}</li>
  <li><strong>Next-Gen Visual Fidelity:</strong> Modern shaders, volumetric lighting, and high-framerate performance.</li>
  <li><strong>Deep Gameplay Systems:</strong> Fluid combat mechanics, responsive controls, and rich world building.</li>
</ul>`;
}

function mapRowToGame(row: Record<string, unknown>): TrendingGame {
  const slug = String(row.slug || row.id || "");
  const title = String(row.title || "Untitled Game");
  const category = String(row.category || "Trending Game");
  const description = String(row.description || "");
  return {
    id: String(row.id),
    slug,
    title,
    category,
    imageUrl: String(row.image_url || ""),
    isFeatured: Boolean(row.is_featured),
    isActive: row.is_active !== false,
    description,
    rating: row.rating ? String(row.rating) : undefined,
    href: `/games/${slug}`,
    content: row.content
      ? String(row.content)
      : generateDefaultGameMarkdown(title, category, description),
  };
}

export async function getTrendingGames(options?: {
  activeOnly?: boolean;
}): Promise<TrendingGame[]> {
  await ensureSchema();
  const pool = getPool();
  const query = options?.activeOnly
    ? "SELECT * FROM trending_games WHERE is_active = true ORDER BY sort_order ASC, id ASC"
    : "SELECT * FROM trending_games ORDER BY sort_order ASC, id ASC";

  const res = await pool.query(query);
  return res.rows.map((row) => mapRowToGame(row));
}

export async function saveTrendingGames(games: TrendingGame[]): Promise<TrendingGame[]> {
  if (!Array.isArray(games) || games.length === 0) {
    throw new Error("Games list must be a non-empty array");
  }

  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();

  const formatted: TrendingGame[] = games.map((game, index) => {
    const slug = game.slug || slugify(game.title) || `game-${index + 1}`;
    const isFeatured = Boolean(game.isFeatured);

    return {
      id: game.id || slug,
      slug,
      title: game.title || "Untitled Game",
      category: game.category || "Trending Game",
      imageUrl: game.imageUrl || "/images/games/gta-vi.jpg",
      isFeatured,
      isActive: game.isActive !== false,
      description: game.description || "",
      rating: game.rating,
      href: `/games/${slug}`,
      content:
        game.content ||
        generateDefaultGameMarkdown(game.title, game.category, game.description),
    };
  });

  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM trending_games");
    for (let i = 0; i < formatted.length; i++) {
      const g = formatted[i];
      await client.query(
        `INSERT INTO trending_games (
          id, sort_order, slug, title, category, image_url,
          is_featured, is_active, description, rating, href, content
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          g.id,
          i,
          g.slug,
          g.title,
          g.category || "Trending Game",
          g.imageUrl,
          Boolean(g.isFeatured),
          g.isActive !== false,
          g.description || "",
          g.rating || null,
          g.href || `/games/${g.slug}`,
          g.content || "",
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

export async function getGameBySlug(slug: string): Promise<TrendingGame | null> {
  const games = await getTrendingGames({ activeOnly: true });
  const normalized = slug.toLowerCase().trim();

  const found = games.find(
    (g) =>
      (g.slug && g.slug.toLowerCase() === normalized) ||
      (g.id && g.id.toLowerCase() === normalized) ||
      g.href?.endsWith(`/${normalized}`)
  );

  return found || null;
}

export async function getAllGameSlugs(): Promise<string[]> {
  const games = await getTrendingGames({ activeOnly: true });
  return games.map((g) => g.slug || g.id).filter(Boolean) as string[];
}
