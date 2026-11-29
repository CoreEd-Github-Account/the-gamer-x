import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { GamerProfile } from "../types";
import { ensureSchema, getPool } from "./db";

export const GAMER_COOKIE_NAME = "gamerx_user_session";

function getSecretKey(): string {
  return (
    process.env.GAMER_SESSION_SECRET ||
    "gamerx_forum_session_secret_key_32chars_long_2026"
  );
}

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + getSecretKey()).digest("hex");
}

export const INITIAL_GAMERS: (GamerProfile & { passwordHash: string })[] = [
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
];

function mapRowToGamer(row: Record<string, unknown>): GamerProfile & { passwordHash: string } {
  return {
    id: String(row.id),
    username: String(row.username),
    displayName: String(row.display_name || row.username),
    badge: (row.badge as GamerProfile["badge"]) || "Community Member",
    badgeColor: row.badge_color ? String(row.badge_color) : "#2563eb",
    steamId: row.steam_id ? String(row.steam_id) : undefined,
    psnId: row.psn_id ? String(row.psn_id) : undefined,
    karma: Number(row.karma || 0),
    joinedAt: String(row.joined_at || "2026"),
    bio: row.bio ? String(row.bio) : undefined,
    passwordHash: String(row.password_hash),
  };
}

export async function getAllGamers(): Promise<(GamerProfile & { passwordHash: string })[]> {
  await ensureSchema();
  const pool = getPool();
  const res = await pool.query("SELECT * FROM forum_users ORDER BY id ASC");
  return res.rows.map((row) => mapRowToGamer(row));
}

export async function saveAllGamers(
  gamers: (GamerProfile & { passwordHash: string })[]
): Promise<void> {
  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM forum_users");
    for (const g of gamers) {
      await client.query(
        `INSERT INTO forum_users (
          id, username, display_name, badge, badge_color, steam_id, psn_id,
          karma, joined_at, bio, password_hash
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          g.id,
          g.username,
          g.displayName,
          g.badge || null,
          g.badgeColor || null,
          g.steamId || null,
          g.psnId || null,
          Number(g.karma || 0),
          g.joinedAt || "2026",
          g.bio || null,
          g.passwordHash,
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

export async function findGamerByUsername(
  username: string
): Promise<(GamerProfile & { passwordHash: string }) | null> {
  await ensureSchema();
  const pool = getPool();
  const res = await pool.query(
    "SELECT * FROM forum_users WHERE LOWER(username) = LOWER($1) LIMIT 1",
    [username.trim()]
  );
  if (res.rows.length === 0) return null;
  return mapRowToGamer(res.rows[0]);
}

function stripPassword(gamer: GamerProfile & { passwordHash: string }): GamerProfile {
  return {
    id: gamer.id,
    username: gamer.username,
    displayName: gamer.displayName,
    badge: gamer.badge,
    badgeColor: gamer.badgeColor,
    steamId: gamer.steamId,
    psnId: gamer.psnId,
    xboxId: gamer.xboxId,
    karma: gamer.karma,
    joinedAt: gamer.joinedAt,
    bio: gamer.bio,
  };
}

export async function registerGamer(data: {
  username: string;
  password?: string;
  displayName?: string;
  steamId?: string;
  psnId?: string;
}): Promise<GamerProfile> {
  const cleanUsername = data.username.trim().replace(/[^a-zA-Z0-9_]/g, "");
  if (!cleanUsername || cleanUsername.length < 3) {
    throw new Error("Username must be at least 3 alphanumeric characters.");
  }

  const existing = await findGamerByUsername(cleanUsername);
  if (existing) {
    throw new Error(`Username @${cleanUsername} is already registered.`);
  }

  await ensureSchema();
  const pool = getPool();
  const newProfile: GamerProfile & { passwordHash: string } = {
    id: `gamer-${Date.now()}`,
    username: cleanUsername,
    displayName: data.displayName?.trim() || cleanUsername,
    badge: "Community Member",
    badgeColor: "#2563eb",
    steamId: data.steamId?.trim() || undefined,
    psnId: data.psnId?.trim() || undefined,
    karma: 10,
    joinedAt: "Just now",
    passwordHash: hashPassword(data.password || "gaming2026"),
  };

  await pool.query(
    `INSERT INTO forum_users (
      id, username, display_name, badge, badge_color, steam_id, psn_id,
      karma, joined_at, bio, password_hash
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [
      newProfile.id,
      newProfile.username,
      newProfile.displayName,
      newProfile.badge || null,
      newProfile.badgeColor || null,
      newProfile.steamId || null,
      newProfile.psnId || null,
      newProfile.karma,
      newProfile.joinedAt,
      null,
      newProfile.passwordHash,
    ]
  );

  return stripPassword(newProfile);
}

export async function authenticateGamer(
  username: string,
  password?: string
): Promise<GamerProfile | null> {
  const gamer = await findGamerByUsername(username);
  if (!gamer) return null;

  if (password) {
    const hashed = hashPassword(password);
    if (hashed !== gamer.passwordHash) {
      return null;
    }
  }

  return stripPassword(gamer);
}

function signPayload(payload: string): string {
  const hmac = crypto.createHmac("sha256", getSecretKey());
  hmac.update(payload);
  return hmac.digest("hex");
}

export function createGamerToken(profile: GamerProfile): string {
  const timestamp = Date.now();
  const payload = Buffer.from(
    JSON.stringify({
      id: profile.id,
      username: profile.username,
      displayName: profile.displayName,
      badge: profile.badge,
      badgeColor: profile.badgeColor,
      steamId: profile.steamId,
      psnId: profile.psnId,
      timestamp,
    })
  ).toString("base64url");

  const signature = signPayload(payload);
  return `${payload}.${signature}`;
}

export function verifyGamerToken(token?: string | null): GamerProfile | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  if (signPayload(payload) !== signature) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    const maxAge = 30 * 24 * 60 * 60 * 1000;
    if (Date.now() - decoded.timestamp > maxAge) {
      return null;
    }

    return {
      id: decoded.id,
      username: decoded.username,
      displayName: decoded.displayName || decoded.username,
      badge: decoded.badge || "Community Member",
      badgeColor: decoded.badgeColor || "#2563eb",
      steamId: decoded.steamId,
      psnId: decoded.psnId,
      karma: 50,
      joinedAt: "Active Player",
    };
  } catch {
    return null;
  }
}

export async function getCurrentGamerSession(): Promise<GamerProfile | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(GAMER_COOKIE_NAME)?.value;
  return verifyGamerToken(token);
}

export function getGamerFromRequest(req: NextRequest): GamerProfile | null {
  const token = req.cookies.get(GAMER_COOKIE_NAME)?.value;
  return verifyGamerToken(token);
}
