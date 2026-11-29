import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { Pool } from "pg";

function loadEnvFile(envPath) {
  return fs
    .readFile(envPath, "utf-8")
    .then((raw) => {
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    })
    .catch(() => {});
}

function hashPassword(password) {
  return crypto.createHash("sha256").update(`gamerx_salt_${password}`).digest("hex");
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function readJsonIfExists(filePath) {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function main() {
  const cwd = process.cwd();
  await loadEnvFile(path.join(cwd, ".env"));
  await loadEnvFile(path.join(cwd, ".env.local"));

  const connStr =
    process.env.SUPABSE_DATABASE_URL ||
    process.env.SUPABASE_DATABASE_URL ||
    process.env.DATABASE_URL;

  if (!connStr) {
    throw new Error("SUPABSE_DATABASE_URL not found in environment.");
  }

  const pool = new Pool({
    connectionString: connStr,
    ssl: { rejectUnauthorized: false },
  });

  console.log("Connecting to Supabase PostgreSQL...");
  await pool.query("SELECT 1");
  console.log("Connected! Ensuring schema...");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS stories (
      id TEXT PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'News',
      date TEXT NOT NULL DEFAULT '',
      read_time TEXT NOT NULL DEFAULT '3 min read',
      image_url TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      is_main BOOLEAN NOT NULL DEFAULT false,
      is_active BOOLEAN NOT NULL DEFAULT true,
      is_hero BOOLEAN NOT NULL DEFAULT false,
      hero_number TEXT,
      hero_badge TEXT,
      hero_cta_text TEXT,
      hero_image_url TEXT,
      hero_description TEXT,
      href TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS trending_games (
      id TEXT PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Trending Game',
      image_url TEXT NOT NULL DEFAULT '',
      is_featured BOOLEAN NOT NULL DEFAULT false,
      is_active BOOLEAN NOT NULL DEFAULT true,
      description TEXT NOT NULL DEFAULT '',
      rating TEXT,
      href TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS industry_articles (
      id TEXT PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      number TEXT NOT NULL DEFAULT '01',
      slug TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Market Report',
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      excerpt TEXT,
      date TEXT NOT NULL DEFAULT '',
      read_time TEXT NOT NULL DEFAULT '5 min read',
      image_url TEXT NOT NULL DEFAULT '',
      is_active BOOLEAN NOT NULL DEFAULT true,
      href TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS hardware_items (
      id TEXT PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'GPUs & CPUs',
      specs_badge TEXT,
      rating TEXT,
      date TEXT NOT NULL DEFAULT '',
      read_time TEXT NOT NULL DEFAULT '5 min read',
      image_url TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      is_featured BOOLEAN NOT NULL DEFAULT false,
      href TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      section TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      portfolio_url TEXT,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      pitch TEXT NOT NULL,
      estimated_words TEXT,
      samples TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    DROP TABLE IF EXISTS forum_threads;
    CREATE TABLE forum_threads (
      id TEXT PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Community Lounge',
      is_pinned BOOLEAN NOT NULL DEFAULT false,
      upvotes INT NOT NULL DEFAULT 0,
      views INT NOT NULL DEFAULT 0,
      replies_count INT NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_activity TEXT NOT NULL DEFAULT 'Just now',
      author JSONB NOT NULL DEFAULT '{}'::jsonb,
      content TEXT NOT NULL,
      reactions JSONB NOT NULL DEFAULT '{"hype":0,"playedIt":0,"rip":0,"insightful":0}'::jsonb,
      replies JSONB NOT NULL DEFAULT '[]'::jsonb
    );

    CREATE TABLE IF NOT EXISTS forum_users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      badge TEXT,
      badge_color TEXT,
      steam_id TEXT,
      psn_id TEXT,
      karma INT NOT NULL DEFAULT 0,
      joined_at TEXT NOT NULL,
      bio TEXT,
      password_hash TEXT NOT NULL
    );
  `);

  const dataDir = path.join(cwd, "src", "data");

  // 1. Stories
  const stories = await readJsonIfExists(path.join(dataDir, "stories.json"));
  for (let i = 0; i < stories.length; i++) {
    const s = stories[i];
    const slug = s.slug || s.id || slugify(s.title);
    await pool.query(
      `INSERT INTO stories (
        id, sort_order, slug, title, category, date, read_time, image_url,
        description, is_main, is_active, is_hero, hero_number, hero_badge,
        hero_cta_text, hero_image_url, hero_description, href, content
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
      ON CONFLICT (id) DO UPDATE SET
        sort_order=EXCLUDED.sort_order, slug=EXCLUDED.slug, title=EXCLUDED.title,
        category=EXCLUDED.category, date=EXCLUDED.date, read_time=EXCLUDED.read_time,
        image_url=EXCLUDED.image_url, description=EXCLUDED.description,
        is_main=EXCLUDED.is_main, is_active=EXCLUDED.is_active, is_hero=EXCLUDED.is_hero,
        hero_number=EXCLUDED.hero_number, hero_badge=EXCLUDED.hero_badge,
        hero_cta_text=EXCLUDED.hero_cta_text, hero_image_url=EXCLUDED.hero_image_url,
        hero_description=EXCLUDED.hero_description, href=EXCLUDED.href, content=EXCLUDED.content`,
      [
        s.id || slug,
        i,
        slug,
        s.title || "Untitled Story",
        s.category || "News",
        s.date || "May 2026",
        s.readTime || "3 min read",
        s.imageUrl || "",
        s.description || "",
        Boolean(s.isMain),
        s.isActive !== false,
        Boolean(s.isHero),
        s.heroNumber || null,
        s.heroBadge || null,
        s.heroCtaText || null,
        s.heroImageUrl || null,
        s.heroDescription || null,
        `/stories/${slug}`,
        s.content || "",
      ]
    );
  }

  // 2. Trending Games
  const games = await readJsonIfExists(path.join(dataDir, "trending-games.json"));
  for (let i = 0; i < games.length; i++) {
    const g = games[i];
    const slug = g.slug || g.id || slugify(g.title);
    await pool.query(
      `INSERT INTO trending_games (
        id, sort_order, slug, title, category, image_url,
        is_featured, is_active, description, rating, href, content
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      ON CONFLICT (id) DO UPDATE SET
        sort_order=EXCLUDED.sort_order, slug=EXCLUDED.slug, title=EXCLUDED.title,
        category=EXCLUDED.category, image_url=EXCLUDED.image_url,
        is_featured=EXCLUDED.is_featured, is_active=EXCLUDED.is_active,
        description=EXCLUDED.description, rating=EXCLUDED.rating,
        href=EXCLUDED.href, content=EXCLUDED.content`,
      [
        g.id || slug,
        i,
        slug,
        g.title || "Untitled Game",
        g.category || "Trending Game",
        g.imageUrl || "",
        Boolean(g.isFeatured),
        g.isActive !== false,
        g.description || "",
        g.rating || null,
        `/games/${slug}`,
        g.content || "",
      ]
    );
  }

  // 3. Industry Analysis
  const articles = await readJsonIfExists(path.join(dataDir, "industry-analysis.json"));
  for (let i = 0; i < articles.length; i++) {
    const a = articles[i];
    const slug = a.slug || a.id || slugify(a.title);
    await pool.query(
      `INSERT INTO industry_articles (
        id, sort_order, number, slug, category, title, description,
        excerpt, date, read_time, image_url, is_active, href, content
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      ON CONFLICT (id) DO UPDATE SET
        sort_order=EXCLUDED.sort_order, number=EXCLUDED.number, slug=EXCLUDED.slug,
        category=EXCLUDED.category, title=EXCLUDED.title, description=EXCLUDED.description,
        excerpt=EXCLUDED.excerpt, date=EXCLUDED.date, read_time=EXCLUDED.read_time,
        image_url=EXCLUDED.image_url, is_active=EXCLUDED.is_active,
        href=EXCLUDED.href, content=EXCLUDED.content`,
      [
        a.id || slug,
        i,
        a.number || String(i + 1).padStart(2, "0"),
        slug,
        a.category || "Market Report",
        a.title || "Untitled Analysis",
        a.description || "",
        a.excerpt || null,
        a.date || "May 2026",
        a.readTime || "5 min read",
        a.imageUrl || "",
        a.isActive !== false,
        `/analysis/${slug}`,
        a.content || "",
      ]
    );
  }

  // 4. Hardware
  const hardware = await readJsonIfExists(path.join(dataDir, "hardware.json"));
  for (let i = 0; i < hardware.length; i++) {
    const h = hardware[i];
    const slug = h.slug || h.id || slugify(h.title);
    await pool.query(
      `INSERT INTO hardware_items (
        id, sort_order, slug, title, category, specs_badge, rating,
        date, read_time, image_url, description, is_featured, href, content
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      ON CONFLICT (id) DO UPDATE SET
        sort_order=EXCLUDED.sort_order, slug=EXCLUDED.slug, title=EXCLUDED.title,
        category=EXCLUDED.category, specs_badge=EXCLUDED.specs_badge, rating=EXCLUDED.rating,
        date=EXCLUDED.date, read_time=EXCLUDED.read_time, image_url=EXCLUDED.image_url,
        description=EXCLUDED.description, is_featured=EXCLUDED.is_featured,
        href=EXCLUDED.href, content=EXCLUDED.content`,
      [
        h.id || slug,
        i,
        slug,
        h.title || "Untitled Hardware",
        h.category || "GPUs & CPUs",
        h.specsBadge || null,
        h.rating || null,
        h.date || "May 2026",
        h.readTime || "5 min read",
        h.imageUrl || "",
        h.description || "",
        Boolean(h.isFeatured),
        `/hardware/${slug}`,
        h.content || "",
      ]
    );
  }

  // 5. Categories (from categories.json or defaults)
  const existingCats = await readJsonIfExists(path.join(dataDir, "categories.json"));
  const defaultCats = {
    stories: ["News", "Feature", "Hardware", "Review", "Guide", "Analysis"],
    games: ["Action / Adventure", "RPG", "Action RPG", "Shooter", "Strategy", "Indie", "Trending Game"],
    analysis: ["Market Report", "Business Insight", "Developer Interview", "Tech Forecast"],
    hardware: ["GPUs & CPUs", "Consoles", "Handhelds", "Peripherals & Monitors", "Build Guides"],
  };
  const catsToInsert =
    existingCats.length > 0
      ? existingCats
      : Object.entries(defaultCats).flatMap(([section, names]) =>
          names.map((name) => ({
            id: `${section}-${slugify(name)}`,
            name,
            slug: slugify(name),
            section,
            description: "",
            createdAt: new Date().toISOString(),
          }))
        );

  for (let i = 0; i < catsToInsert.length; i++) {
    const c = catsToInsert[i];
    await pool.query(
      `INSERT INTO categories (id, sort_order, name, slug, section, description, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (id) DO UPDATE SET
         sort_order=EXCLUDED.sort_order, name=EXCLUDED.name, slug=EXCLUDED.slug,
         section=EXCLUDED.section, description=EXCLUDED.description`,
      [
        c.id,
        i,
        c.name,
        c.slug || slugify(c.name),
        c.section,
        c.description || "",
        c.createdAt || new Date().toISOString(),
      ]
    );
  }

  // 6. Submissions
  const submissions = await readJsonIfExists(path.join(dataDir, "submissions.json"));
  for (let i = 0; i < submissions.length; i++) {
    const sub = submissions[i];
    await pool.query(
      `INSERT INTO submissions (
        id, sort_order, name, email, portfolio_url, category,
        title, pitch, estimated_words, samples, status, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      ON CONFLICT (id) DO UPDATE SET
        sort_order=EXCLUDED.sort_order, status=EXCLUDED.status`,
      [
        sub.id,
        i,
        sub.name,
        sub.email,
        sub.portfolioUrl || null,
        sub.category,
        sub.title,
        sub.pitch,
        sub.estimatedWords || null,
        sub.samples || null,
        sub.status || "pending",
        sub.createdAt || new Date().toISOString(),
      ]
    );
  }

  // 7. Forum Threads
  const threads = await readJsonIfExists(path.join(dataDir, "forum-threads.json"));
  for (let i = 0; i < threads.length; i++) {
    const t = threads[i];
    await pool.query(
      `INSERT INTO forum_threads (
        id, sort_order, slug, title, category, is_pinned, upvotes, views,
        replies_count, created_at, last_activity, author, content, reactions, replies
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14::jsonb,$15::jsonb)
      ON CONFLICT (id) DO UPDATE SET
        sort_order=EXCLUDED.sort_order, views=EXCLUDED.views,
        upvotes=EXCLUDED.upvotes, replies_count=EXCLUDED.replies_count,
        last_activity=EXCLUDED.last_activity, reactions=EXCLUDED.reactions,
        replies=EXCLUDED.replies`,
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

  // 8. Forum Users (from forum-users.json or initial seeded gamers)
  const usersFile = await readJsonIfExists(path.join(dataDir, "forum-users.json"));
  const initialUsers = [
    {
      id: "gamer-ubaid",
      username: "Ubaid_GX",
      displayName: "Ubaid GX",
      badge: "Staff",
      badgeColor: "#2563eb",
      steamId: "TheGamerX_Admin",
      psnId: "GX_Commander",
      karma: 4200,
      joinedAt: "Jan 2026",
      bio: "Lead Editor & Founder at TheGamerX. PC & PS5 player.",
      passwordHash: hashPassword("gaming2026"),
    },
    {
      id: "gamer-circuit",
      username: "CircuitBreaker",
      displayName: "Circuit Breaker",
      badge: "Hardware Guru",
      badgeColor: "#d97706",
      steamId: "CircuitOverload",
      karma: 3420,
      joinedAt: "Feb 2026",
      bio: "Hardware tester, undervolting nerd & custom loop enthusiast.",
      passwordHash: hashPassword("gaming2026"),
    },
    {
      id: "gamer-valkyrie",
      username: "ValkyrieRunner",
      displayName: "Valkyrie",
      badge: "Day 1 Gamer",
      badgeColor: "#7c3aed",
      steamId: "Valkyrie99",
      karma: 1820,
      joinedAt: "March 2026",
      bio: "Action RPG speedrunner & Soulsborne veteran.",
      passwordHash: hashPassword("gaming2026"),
    },
  ];
  const usersToInsert = usersFile.length > 0 ? usersFile : initialUsers;
  for (const u of usersToInsert) {
    await pool.query(
      `INSERT INTO forum_users (
        id, username, display_name, badge, badge_color, steam_id, psn_id,
        karma, joined_at, bio, password_hash
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (id) DO NOTHING`,
      [
        u.id,
        u.username,
        u.displayName,
        u.badge || null,
        u.badgeColor || null,
        u.steamId || null,
        u.psnId || null,
        Number(u.karma || 0),
        u.joinedAt || "2026",
        u.bio || null,
        u.passwordHash,
      ]
    );
  }

  // Print summary
  const tables = [
    "stories",
    "trending_games",
    "industry_articles",
    "hardware_items",
    "categories",
    "submissions",
    "forum_threads",
    "forum_users",
  ];
  for (const tbl of tables) {
    const res = await pool.query(`SELECT COUNT(*)::int AS cnt FROM ${tbl}`);
    console.log(`  - ${tbl}: ${res.rows[0].cnt} rows`);
  }

  await pool.end();
  console.log("Migration complete!");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
