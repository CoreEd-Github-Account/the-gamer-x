import { PitchSubmission } from "../types";
import { ensureSchema, getPool } from "./db";

function mapRowToSubmission(row: Record<string, unknown>): PitchSubmission {
  return {
    id: String(row.id),
    name: String(row.name || ""),
    email: String(row.email || ""),
    portfolioUrl: row.portfolio_url ? String(row.portfolio_url) : undefined,
    category: String(row.category || "Industry Analysis") as PitchSubmission["category"],
    title: String(row.title || ""),
    pitch: String(row.pitch || ""),
    estimatedWords: row.estimated_words ? String(row.estimated_words) : undefined,
    samples: row.samples ? String(row.samples) : undefined,
    status: (row.status as PitchSubmission["status"]) || "pending",
    createdAt: row.created_at
      ? new Date(String(row.created_at)).toISOString()
      : new Date().toISOString(),
  };
}

export async function getSubmissions(): Promise<PitchSubmission[]> {
  try {
    await ensureSchema();
    const pool = getPool();
    const res = await pool.query(
      "SELECT * FROM submissions ORDER BY sort_order ASC, created_at DESC"
    );
    return res.rows.map((row) => mapRowToSubmission(row));
  } catch (error) {
    console.error("Error reading submissions from DB:", error);
    return [];
  }
}

export async function saveSubmissions(
  submissions: PitchSubmission[]
): Promise<boolean> {
  try {
    await ensureSchema();
    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM submissions");
      for (let i = 0; i < submissions.length; i++) {
        const sub = submissions[i];
        await client.query(
          `INSERT INTO submissions (
            id, sort_order, name, email, portfolio_url, category,
            title, pitch, estimated_words, samples, status, created_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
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
      await client.query("COMMIT");
      return true;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Error saving submissions to DB:", error);
    return false;
  }
}

export async function addSubmission(
  pitch: Omit<PitchSubmission, "id" | "status" | "createdAt">
): Promise<PitchSubmission | null> {
  try {
    const submissions = await getSubmissions();
    const newSubmission: PitchSubmission = {
      ...pitch,
      id: `gx-pitch-${Date.now().toString().slice(-5)}`,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    const updated = [newSubmission, ...submissions];
    const success = await saveSubmissions(updated);
    if (success) {
      return newSubmission;
    }
  } catch (error) {
    console.error("Error adding pitch submission:", error);
  }
  return null;
}
