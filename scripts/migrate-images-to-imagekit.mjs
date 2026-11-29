import fs from "fs/promises";
import path from "path";
import { Pool } from "pg";

async function loadEnvFile(envPath) {
  try {
    const raw = await fs.readFile(envPath, "utf-8");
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
  } catch {
    // ignore missing env file
  }
}

async function uploadFileToImageKit(privateKey, filePath, folder, fileName) {
  const buffer = await fs.readFile(filePath);
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(buffer)]), fileName);
  form.append("fileName", fileName);
  form.append("folder", folder);
  form.append("tags", "thegamerx,migrated");
  form.append("useUniqueFileName", "false");

  const token = Buffer.from(`${privateKey}:`).toString("base64");
  const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: { Authorization: `Basic ${token}` },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Upload failed for ${fileName} (${res.status}): ${errText}`);
  }
  return await res.json();
}

async function main() {
  const cwd = process.cwd();
  await loadEnvFile(path.join(cwd, ".env"));
  await loadEnvFile(path.join(cwd, ".env.local"));

  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const connStr =
    process.env.SUPABSE_DATABASE_URL ||
    process.env.SUPABASE_DATABASE_URL ||
    process.env.DATABASE_URL;

  if (!privateKey) throw new Error("IMAGEKIT_PRIVATE_KEY missing in .env");
  if (!connStr) throw new Error("SUPABSE_DATABASE_URL missing in .env");

  const publicImagesRoot = path.join(cwd, "public", "images");
  const subdirs = ["stories", "games", "industry", "reviews", "hero"];
  const urlMap = new Map();

  for (const dir of subdirs) {
    const fullDir = path.join(publicImagesRoot, dir);
    let files = [];
    try {
      files = await fs.readdir(fullDir);
    } catch {
      continue;
    }

    for (const fileName of files) {
      if (fileName.startsWith(".")) continue;
      if (!/\.(jpg|jpeg|png|webp|gif)$/i.test(fileName)) continue;

      const localRelPath = `/images/${dir}/${fileName}`;
      const absPath = path.join(fullDir, fileName);
      const uploaded = await uploadFileToImageKit(
        privateKey,
        absPath,
        `/thegamerx/${dir}`,
        fileName
      );
      urlMap.set(localRelPath, uploaded.url);
      console.log(`Uploaded ${localRelPath} -> ${uploaded.url}`);
    }
  }

  console.log(`Uploaded ${urlMap.size} images to ImageKit.io. Updating Supabase DB...`);

  const pool = new Pool({
    connectionString: connStr,
    ssl: { rejectUnauthorized: false },
  });

  const updateColumn = async (table, col) => {
    let updatedCount = 0;
    for (const [localPath, ikUrl] of urlMap.entries()) {
      const res = await pool.query(
        `UPDATE ${table} SET ${col} = $1 WHERE ${col} = $2`,
        [ikUrl, localPath]
      );
      updatedCount += res.rowCount || 0;
    }
    console.log(`  - ${table}.${col}: ${updatedCount} rows updated`);
  };

  await updateColumn("stories", "image_url");
  await updateColumn("stories", "hero_image_url");
  await updateColumn("trending_games", "image_url");
  await updateColumn("industry_articles", "image_url");
  await updateColumn("hardware_items", "image_url");

  await pool.end();
  console.log("ImageKit migration complete!");
}

main().catch((err) => {
  console.error("ImageKit migration failed:", err);
  process.exit(1);
});
