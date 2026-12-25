import { Pool } from "pg";

declare global {
  var __gamerxPgPool: Pool | undefined;
  var __gamerxSchemaReady: Promise<void> | undefined;
}

function getConnectionString(): string {
  const url =
    process.env.SUPABSE_DATABASE_URL ||
    process.env.SUPABASE_DATABASE_URL ||
    process.env.DATABASE_URL;

  if (!url) {
    throw new Error(
      "Database connection string missing. Set SUPABSE_DATABASE_URL in .env."
    );
  }
  return url;
}

export function getPool(): Pool {
  if (!globalThis.__gamerxPgPool) {
    const pool = new Pool({
      connectionString: getConnectionString(),
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
    pool.on("error", (err) => {
      console.error("Unexpected PostgreSQL pool error:", err.message);
    });
    globalThis.__gamerxPgPool = pool;
  }
  return globalThis.__gamerxPgPool;
}

async function runSchemaQuery(): Promise<void> {
  const pool = getPool();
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
          likes INT NOT NULL DEFAULT 0,
          dislikes INT NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        ALTER TABLE stories ADD COLUMN IF NOT EXISTS likes INT NOT NULL DEFAULT 0;
        ALTER TABLE stories ADD COLUMN IF NOT EXISTS dislikes INT NOT NULL DEFAULT 0;

        CREATE TABLE IF NOT EXISTS story_votes (
          story_slug TEXT NOT NULL,
          user_id TEXT NOT NULL,
          vote SMALLINT NOT NULL CHECK (vote IN (1, -1)),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (story_slug, user_id)
        );
        CREATE INDEX IF NOT EXISTS idx_story_votes_story_slug ON story_votes (story_slug);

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

        CREATE TABLE IF NOT EXISTS forum_threads (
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
          replies JSONB NOT NULL DEFAULT '[]'::jsonb,
          likes INT NOT NULL DEFAULT 0,
          dislikes INT NOT NULL DEFAULT 0,
          topics JSONB NOT NULL DEFAULT '[]'::jsonb
        );

        ALTER TABLE forum_threads ADD COLUMN IF NOT EXISTS likes INT NOT NULL DEFAULT 0;
        ALTER TABLE forum_threads ADD COLUMN IF NOT EXISTS dislikes INT NOT NULL DEFAULT 0;
        ALTER TABLE forum_threads ADD COLUMN IF NOT EXISTS topics JSONB NOT NULL DEFAULT '[]'::jsonb;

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

        CREATE TABLE IF NOT EXISTS forum_discussions (
          id TEXT PRIMARY KEY,
          game_id TEXT,
          game_slug TEXT NOT NULL,
          topic_id TEXT,
          parent_id TEXT,
          user_id TEXT,
          author_name TEXT NOT NULL DEFAULT 'GamerPlayer',
          title TEXT,
          tag TEXT NOT NULL DEFAULT 'Discussion',
          content TEXT NOT NULL,
          likes INT NOT NULL DEFAULT 0,
          dislikes INT NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_forum_discussions_game_slug ON forum_discussions (game_slug);
        CREATE INDEX IF NOT EXISTS idx_forum_discussions_game_id ON forum_discussions (game_id);
        CREATE INDEX IF NOT EXISTS idx_forum_discussions_user_id ON forum_discussions (user_id);
        CREATE INDEX IF NOT EXISTS idx_forum_discussions_topic_id ON forum_discussions (topic_id);
        CREATE INDEX IF NOT EXISTS idx_forum_discussions_parent_id ON forum_discussions (parent_id);
      `);
}

export async function ensureSchema(): Promise<void> {
  if (!globalThis.__gamerxSchemaReady) {
    globalThis.__gamerxSchemaReady = (async () => {
      try {
        await runSchemaQuery();
      } catch (err) {
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code === "ENOTFOUND" || code === "EAI_AGAIN" || code === "ETIMEDOUT") {
          await new Promise((r) => setTimeout(r, 350));
          await runSchemaQuery();
        } else {
          throw err;
        }
      }
    })().catch((err) => {
      globalThis.__gamerxSchemaReady = undefined;
      throw err;
    });
  }
  return globalThis.__gamerxSchemaReady;
}
