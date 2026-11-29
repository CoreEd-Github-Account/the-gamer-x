import { ensureSchema, getPool } from "./db";
import { slugify } from "./hero";

export type CategorySection = "stories" | "games" | "analysis" | "hardware";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  section: CategorySection;
  description?: string;
  createdAt: string;
}

function mapRowToCategory(row: Record<string, unknown>): CategoryItem {
  return {
    id: String(row.id),
    name: String(row.name || "Untitled"),
    slug: String(row.slug || ""),
    section: (row.section as CategorySection) || "stories",
    description: row.description ? String(row.description) : "",
    createdAt: row.created_at
      ? new Date(String(row.created_at)).toISOString()
      : new Date().toISOString(),
  };
}

export async function getCategories(): Promise<CategoryItem[]> {
  await ensureSchema();
  const pool = getPool();
  const res = await pool.query(
    "SELECT * FROM categories ORDER BY sort_order ASC, id ASC"
  );
  return res.rows.map((row) => mapRowToCategory(row));
}

export async function saveCategories(
  categories: CategoryItem[]
): Promise<CategoryItem[]> {
  if (!Array.isArray(categories)) {
    throw new Error("Categories must be an array");
  }

  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();

  const formatted: CategoryItem[] = categories.map((cat, idx) => {
    const name = (cat.name || "").trim() || `Category ${idx + 1}`;
    const slug = (cat.slug || "").trim() || slugify(name) || `category-${idx + 1}`;
    const section: CategorySection =
      cat.section === "games" ||
      cat.section === "analysis" ||
      cat.section === "hardware"
        ? cat.section
        : "stories";

    return {
      id: cat.id || `${section}-${slug}-${idx}`,
      name,
      slug,
      section,
      description: cat.description || "",
      createdAt: cat.createdAt || new Date().toISOString(),
    };
  });

  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM categories");
    for (let i = 0; i < formatted.length; i++) {
      const c = formatted[i];
      await client.query(
        `INSERT INTO categories (id, sort_order, name, slug, section, description, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [c.id, i, c.name, c.slug, c.section, c.description || "", c.createdAt]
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
