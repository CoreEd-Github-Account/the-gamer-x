import { HardwareItem } from "../types";
import { ensureSchema, getPool } from "./db";
import { slugify } from "./hero";

function mapRowToHardware(row: Record<string, unknown>): HardwareItem {
  const slug = String(row.slug || row.id || "");
  return {
    id: String(row.id),
    slug,
    title: String(row.title || "Untitled Hardware"),
    category: String(row.category || "GPUs & CPUs") as HardwareItem["category"],
    specsBadge: row.specs_badge ? String(row.specs_badge) : undefined,
    rating: row.rating ? String(row.rating) : undefined,
    date: String(row.date || "May 2026"),
    readTime: String(row.read_time || "5 min read"),
    imageUrl: String(row.image_url || ""),
    description: String(row.description || ""),
    isFeatured: Boolean(row.is_featured),
    href: `/hardware/${slug}`,
    content: String(row.content || ""),
  };
}

export async function getHardwareItems(): Promise<HardwareItem[]> {
  await ensureSchema();
  const pool = getPool();
  const res = await pool.query(
    "SELECT * FROM hardware_items ORDER BY sort_order ASC, id ASC"
  );
  return res.rows.map((row) => mapRowToHardware(row));
}

export async function getHardwareBySlug(slug: string): Promise<HardwareItem | null> {
  const items = await getHardwareItems();
  const match = items.find((item) => item.slug === slug || item.id === slug);
  return match || null;
}

export async function saveHardwareItems(items: HardwareItem[]): Promise<HardwareItem[]> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Hardware items must be a non-empty array");
  }

  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();

  const cleaned: HardwareItem[] = items.map((item, idx) => {
    const slug = item.slug || slugify(item.title) || `hw-${idx + 1}`;
    return {
      ...item,
      id: item.id || slug || `hw-${Date.now()}-${idx}`,
      slug,
      href: `/hardware/${slug}`,
    };
  });

  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM hardware_items");
    for (let i = 0; i < cleaned.length; i++) {
      const h = cleaned[i];
      await client.query(
        `INSERT INTO hardware_items (
          id, sort_order, slug, title, category, specs_badge, rating,
          date, read_time, image_url, description, is_featured, href, content
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          h.id,
          i,
          h.slug,
          h.title,
          h.category,
          h.specsBadge || null,
          h.rating || null,
          h.date,
          h.readTime,
          h.imageUrl,
          h.description,
          Boolean(h.isFeatured),
          h.href || `/hardware/${h.slug}`,
          h.content || "",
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

  return cleaned;
}

export async function getAllHardwareSlugs(): Promise<string[]> {
  const items = await getHardwareItems();
  return items.map((item) => item.slug).filter(Boolean);
}
