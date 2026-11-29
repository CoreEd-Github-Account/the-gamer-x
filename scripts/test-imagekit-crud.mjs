import fs from "fs/promises";
import path from "path";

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
    // ignore
  }
}

async function main() {
  const cwd = process.cwd();
  await loadEnvFile(path.join(cwd, ".env"));
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) throw new Error("IMAGEKIT_PRIVATE_KEY missing");

  const authHeader = `Basic ${Buffer.from(`${privateKey}:`).toString("base64")}`;

  // 1x1 transparent PNG bytes for clean CRUD test
  const samplePng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    "base64"
  );

  // 1. CREATE (Upload)
  console.log("1. Testing CREATE (Upload to ImageKit)...");
  const form = new FormData();
  form.append("file", new Blob([samplePng], { type: "image/png" }), "crud-test.png");
  form.append("fileName", "crud-test.png");
  form.append("folder", "/thegamerx/crud-test");
  form.append("tags", "crud-test,initial");
  form.append("useUniqueFileName", "true");

  const createRes = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: { Authorization: authHeader },
    body: form,
  });
  if (!createRes.ok) throw new Error(`CREATE failed: ${await createRes.text()}`);
  const created = await createRes.json();
  console.log(`   PASS: Uploaded fileId=${created.fileId}, url=${created.url}`);

  // 2. READ (List)
  console.log("2. Testing READ (List files in /thegamerx/crud-test)...");
  const listRes = await fetch(
    "https://api.imagekit.io/v1/files?path=/thegamerx/crud-test&limit=10",
    { headers: { Authorization: authHeader } }
  );
  if (!listRes.ok) throw new Error(`READ failed: ${await listRes.text()}`);
  const listed = await listRes.json();
  const found = listed.some((f) => f.fileId === created.fileId);
  if (!found) throw new Error("READ failed: uploaded file not found in listing");
  console.log(`   PASS: Found ${listed.length} file(s) including ${created.fileId}`);

  // 3. UPDATE (Details / Tags)
  console.log("3. Testing UPDATE (Patch tags)...");
  const updateRes = await fetch(
    `https://api.imagekit.io/v1/files/${encodeURIComponent(created.fileId)}/details`,
    {
      method: "PATCH",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ tags: ["crud-test", "updated-tag"] }),
    }
  );
  if (!updateRes.ok) throw new Error(`UPDATE failed: ${await updateRes.text()}`);
  const updated = await updateRes.json();
  console.log(`   PASS: Updated tags=${JSON.stringify(updated.tags)}`);

  // 4. DELETE
  console.log("4. Testing DELETE...");
  const deleteRes = await fetch(
    `https://api.imagekit.io/v1/files/${encodeURIComponent(created.fileId)}`,
    {
      method: "DELETE",
      headers: { Authorization: authHeader },
    }
  );
  if (!deleteRes.ok) throw new Error(`DELETE failed: ${await deleteRes.text()}`);
  console.log(`   PASS: Deleted fileId=${created.fileId}`);

  console.log("All ImageKit.io CRUD tests passed!");
}

main().catch((err) => {
  console.error("CRUD test failed:", err);
  process.exit(1);
});
