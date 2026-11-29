import { marked } from "marked";
import { IndustryArticle } from "../types";
import { ensureSchema, getPool } from "./db";
import { slugify } from "./hero";

export async function renderMarkdownToHtml(content: string): Promise<string> {
  if (!content) return "";
  if (/<[a-z][\s\S]*>/i.test(content)) {
    return content;
  }
  return (await marked.parse(content, { gfm: true, breaks: true })) as string;
}

export function generateDefaultAnalysisMarkdown(
  title: string,
  category?: string,
  description?: string
): string {
  return `<h2>${title}</h2>
<p>Welcome to this in-depth industry breakdown by the <strong>TheGamerX Intelligence</strong> desk.</p>
<p>${description || "Our team provides deep-dive market research, developer insights, and technology forecasts shaping the future of global gaming."}</p>
<h3>Key Market Takeaways</h3>
<ul>
  <li><strong>Strategic Realignment:</strong> Evolving monetization frameworks and shifting player demographics.</li>
  <li><strong>Technology Breakthroughs:</strong> Next-generation engines, cloud pipelines, and hardware adoption curves.</li>
  <li><strong>Long-Term Industry Impact:</strong> What this means for studios, publishers, and players worldwide.</li>
</ul>`;
}

function mapRowToArticle(row: Record<string, unknown>, index: number): IndustryArticle {
  const slug = String(row.slug || row.id || "");
  const title = String(row.title || "Untitled Analysis");
  const category = String(row.category || "Market Report");
  const description = String(row.description || "");
  return {
    id: String(row.id),
    slug,
    number: String(row.number || String(index + 1).padStart(2, "0")),
    category,
    title,
    description,
    excerpt: row.excerpt ? String(row.excerpt) : undefined,
    date: String(row.date || "May 2026"),
    readTime: String(row.read_time || "5 min read"),
    imageUrl: String(row.image_url || ""),
    isActive: row.is_active !== false,
    href: `/analysis/${slug}`,
    content: row.content
      ? String(row.content)
      : generateDefaultAnalysisMarkdown(title, category, description),
  };
}

export async function getIndustryArticles(options?: {
  activeOnly?: boolean;
}): Promise<IndustryArticle[]> {
  await ensureSchema();
  const pool = getPool();
  const query = options?.activeOnly
    ? "SELECT * FROM industry_articles WHERE is_active = true ORDER BY sort_order ASC, id ASC"
    : "SELECT * FROM industry_articles ORDER BY sort_order ASC, id ASC";

  const res = await pool.query(query);
  return res.rows.map((row, idx) => mapRowToArticle(row, idx));
}

export async function saveIndustryArticles(
  articles: IndustryArticle[]
): Promise<IndustryArticle[]> {
  if (!Array.isArray(articles) || articles.length === 0) {
    throw new Error("Industry analysis articles must be a non-empty array");
  }

  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();

  const formatted: IndustryArticle[] = articles.map((article, index) => {
    const slug = article.slug || slugify(article.title) || `analysis-${index + 1}`;
    const number = article.number || String(index + 1).padStart(2, "0");

    return {
      id: article.id || slug,
      slug,
      number,
      category: article.category || "Market Report",
      title: article.title || "Untitled Analysis",
      description: article.description || "",
      excerpt: article.excerpt,
      date: article.date || "May 2026",
      readTime: article.readTime || "5 min read",
      imageUrl: article.imageUrl || "/images/industry/ubisoft.jpg",
      isActive: article.isActive !== false,
      href: `/analysis/${slug}`,
      content:
        article.content ||
        generateDefaultAnalysisMarkdown(
          article.title,
          article.category,
          article.description
        ),
    };
  });

  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM industry_articles");
    for (let i = 0; i < formatted.length; i++) {
      const a = formatted[i];
      await client.query(
        `INSERT INTO industry_articles (
          id, sort_order, number, slug, category, title, description,
          excerpt, date, read_time, image_url, is_active, href, content
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          a.id,
          i,
          a.number,
          a.slug,
          a.category,
          a.title,
          a.description,
          a.excerpt || null,
          a.date,
          a.readTime,
          a.imageUrl,
          a.isActive !== false,
          a.href || `/analysis/${a.slug}`,
          a.content || "",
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

export async function getAnalysisBySlug(slug: string): Promise<IndustryArticle | null> {
  const articles = await getIndustryArticles({ activeOnly: true });
  const normalized = slug.toLowerCase().trim();

  const found = articles.find(
    (a) =>
      (a.slug && a.slug.toLowerCase() === normalized) ||
      (a.id && a.id.toLowerCase() === normalized) ||
      a.href?.endsWith(`/${normalized}`)
  );

  return found || null;
}

export async function getAllAnalysisSlugs(): Promise<string[]> {
  const articles = await getIndustryArticles({ activeOnly: true });
  return articles.map((a) => a.slug || a.id).filter(Boolean) as string[];
}
